"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cancelCalmSpeech, unlockCalmAudio } from "./calmVoice";
import { safeReadJsonResponse } from "./clientUploadPrep";

export interface UseCalmMicOptions {
  micLang: "hi-IN" | "en-IN";
  language: "en" | "hi";
  contextHint?: string;
  onLivePreview?: (text: string) => void;
  onTranscript: (text: string) => void | Promise<void>;
}

interface BrowserSpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const MAX_RECORDING_SECONDS = 75;

function pickSupportedRecorderMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4;codecs=mp4a.40.2",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    } catch {
      // Ignore probe error and continue
    }
  }
  return "";
}

function describeMicError(err: unknown, language: "en" | "hi"): string {
  const name =
    err && typeof err === "object" && "name" in err
      ? String((err as { name?: unknown }).name)
      : "";

  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return language === "hi"
      ? "माइक्रोफ़ोन की अनुमति नहीं मिली। कृपया ब्राउज़र के एड्रेस बार (Lock/Site settings) और macOS System Settings -> Microphone में अनुमति दें।"
      : "Microphone permission is blocked. Allow Microphone access in your browser address bar settings (or macOS System Settings -> Privacy & Security -> Microphone) and try again.";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return language === "hi"
      ? "इस डिवाइस पर कोई माइक्रोफ़ोन नहीं मिला। कृपया माइक कनेक्ट करके दोबारा प्रयास करें।"
      : "No microphone device was detected on this system.";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return language === "hi"
      ? "माइक्रोफ़ोन किसी अन्य ऐप में उपयोग हो रहा है। कृपया उसे बंद करके पुनः प्रयास करें।"
      : "Your microphone is busy in another application. Close the other app and try again.";
  }
  return err instanceof Error && err.message
    ? err.message
    : language === "hi"
    ? "माइक्रोफ़ोन शुरू नहीं हो सका।"
    : "Could not start microphone capture.";
}

export function formatMicDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function useCalmMicRecorder({
  micLang,
  language,
  contextHint,
  onLivePreview,
  onTranscript,
}: UseCalmMicOptions) {
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const startingRef = useRef(false);
  const discardRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterTimerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const peakAudioLevelRef = useRef<number>(0);
  const speechRecRef = useRef<BrowserSpeechRecognitionLike | null>(null);
  const livePreviewTextRef = useRef<string>("");

  const optionsRef = useRef({
    micLang,
    language,
    contextHint,
    onLivePreview,
    onTranscript,
  });
  useEffect(() => {
    optionsRef.current = {
      micLang,
      language,
      contextHint,
      onLivePreview,
      onTranscript,
    };
  }, [micLang, language, contextHint, onLivePreview, onTranscript]);

  const cleanupHardware = useCallback(() => {
    if (meterTimerRef.current !== null) {
      window.clearInterval(meterTimerRef.current);
      meterTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      speechRecRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        void audioCtxRef.current.close();
      } catch {
        // Ignore close errors
      }
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      streamRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      discardRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore cleanup error
        }
      }
      cleanupHardware();
    };
  }, [cleanupHardware]);

  const stopRecording = useCallback(() => {
    unlockCalmAudio();
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        setListening(false);
        cleanupHardware();
      }
    } else {
      setListening(false);
      cleanupHardware();
    }
  }, [cleanupHardware]);

  const cancelRecording = useCallback(() => {
    discardRef.current = true;
    setMicError(null);
    stopRecording();
  }, [stopRecording]);

  const startRecording = useCallback(async () => {
    if (startingRef.current || listening || transcribing) return;
    startingRef.current = true;
    discardRef.current = false;
    peakAudioLevelRef.current = 0;
    livePreviewTextRef.current = "";
    setMicError(null);
    cancelCalmSpeech();
    unlockCalmAudio();

    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      ) {
        setMicError(
          optionsRef.current.language === "hi"
            ? "इस ब्राउज़र में ऑडियो रिकॉर्डिंग उपलब्ध नहीं है। कृपया Chrome/Safari उपयोग करें या अपना प्रश्न टाइप करें।"
            : "Audio capture is unavailable in this browser context. Please type your question or try Chrome/Safari."
        );
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = pickSupportedRecorderMimeType();
      const rec = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      recorderRef.current = rec;

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      rec.onerror = () => {
        setListening(false);
        cleanupHardware();
        setMicError(
          optionsRef.current.language === "hi"
            ? "माइक्रोफ़ोन रिकॉर्डिंग में समस्या आई। कृपया पुनः प्रयास करें।"
            : "Microphone recording encountered an unexpected error. Please try again."
        );
      };

      rec.onstop = async () => {
        setListening(false);
        cleanupHardware();
        const recordedChunks = chunksRef.current;
        chunksRef.current = [];
        recorderRef.current = null;

        if (discardRef.current) {
          discardRef.current = false;
          setElapsedSeconds(0);
          return;
        }

        const blobType = rec.mimeType || mimeType || "audio/webm";
        const audioBlob = new Blob(recordedChunks, { type: blobType });
        const browserInterim = livePreviewTextRef.current.trim();
        const peakLevel = peakAudioLevelRef.current;
        setElapsedSeconds(0);

        if (audioBlob.size < 400) {
          setMicError(
            optionsRef.current.language === "hi"
              ? "आवाज़ बहुत कम थी। माइक दबाने के बाद कृपया स्पष्ट बोलें और फिर बंद करें।"
              : "Recording was too short. Tap Speak, say your Sanskrit or Hindi question, then tap Done."
          );
          return;
        }

        if (peakLevel < 0.012 && !browserInterim && audioBlob.size < 4000) {
          setMicError(
            optionsRef.current.language === "hi"
              ? "माइक्रोफ़ोन से कोई स्पष्ट आवाज़ नहीं मिली। कृपया माइक चेक करें और थोड़ा तेज़ बोलें।"
              : "No audio signal was detected from your microphone. Check your input device and speak a bit louder."
          );
          return;
        }

        setTranscribing(true);
        try {
          const fd = new FormData();
          const ext = blobType.includes("mp4")
            ? "m4a"
            : blobType.includes("ogg")
            ? "ogg"
            : "webm";
          fd.append("audio", audioBlob, `voice.${ext}`);
          fd.append("micLang", optionsRef.current.micLang);
          if (optionsRef.current.contextHint) {
            fd.append("contextHint", optionsRef.current.contextHint);
          }
          if (browserInterim) {
            fd.append("browserTranscript", browserInterim);
          }

          const res = await fetch("/api/voice/transcribe", {
            method: "POST",
            body: fd,
          });
          const parsed = await safeReadJsonResponse<{
            transcript?: string;
            engine?: string;
            error?: string;
          }>(res);

          if (!parsed.ok) {
            setMicError(
              parsed.errorMessage ||
                (optionsRef.current.language === "hi"
                  ? `आवाज़ ट्रांसक्रिप्शन त्रुटि (HTTP ${res.status})। कृपया पुनः प्रयास करें।`
                  : `Voice transcription error (HTTP ${res.status}). Please try again.`)
            );
            return;
          }

          const text = (parsed.data?.transcript || "").trim();
          if (!text) {
            setMicError(
              parsed.data?.engine === "none"
                ? optionsRef.current.language === "hi"
                  ? "वॉइस ट्रांसक्रिप्शन के लिए Settings में Gemini API key जोड़ें।"
                  : "Add your Gemini API key in Settings to enable multilingual voice transcription."
                : optionsRef.current.language === "hi"
                ? "स्पष्ट शब्द सुनाई नहीं दिए। कृपया माइक के थोड़ा पास स्पष्ट बोलें।"
                : "No clear words were heard. Please speak a little closer to your microphone and try again."
            );
            return;
          }

          await optionsRef.current.onTranscript(text);
        } catch {
          setMicError(
            optionsRef.current.language === "hi"
              ? "आवाज़ भेजते समय नेटवर्क त्रुटि हुई।"
              : "Network error while transcribing your voice."
          );
        } finally {
          setTranscribing(false);
        }
      };

      // Optional live SpeechRecognition interim preview (does not affect authoritative audio upload)
      if (optionsRef.current.onLivePreview) {
        try {
          const SpeechRecCtor =
            (
              window as unknown as {
                SpeechRecognition?: new () => BrowserSpeechRecognitionLike;
                webkitSpeechRecognition?: new () => BrowserSpeechRecognitionLike;
              }
            ).SpeechRecognition ||
            (
              window as unknown as {
                webkitSpeechRecognition?: new () => BrowserSpeechRecognitionLike;
              }
            ).webkitSpeechRecognition;

          if (SpeechRecCtor) {
            const sr = new SpeechRecCtor();
            sr.lang = optionsRef.current.micLang;
            sr.continuous = true;
            sr.interimResults = true;
            sr.onresult = (ev) => {
              let combined = "";
              for (let i = 0; i < ev.results.length; i++) {
                const seg = ev.results[i]?.[0]?.transcript;
                if (seg) combined += (combined ? " " : "") + seg.trim();
              }
              if (combined) {
                livePreviewTextRef.current = combined;
                optionsRef.current.onLivePreview?.(combined);
              }
            };
            sr.onerror = () => undefined;
            sr.start();
            speechRecRef.current = sr;
          }
        } catch {
          speechRecRef.current = null;
        }
      }

      // Live audio level meter + timer + max duration guard
      startedAtRef.current = Date.now();
      setElapsedSeconds(0);
      let analyser: AnalyserNode | null = null;
      let samples: Uint8Array<ArrayBuffer> | null = null;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === "suspended") {
            void ctx.resume();
          }
          const source = ctx.createMediaStreamSource(stream);
          analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          samples = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          audioCtxRef.current = ctx;
        }
      } catch {
        analyser = null;
      }

      meterTimerRef.current = window.setInterval(() => {
        const secs = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setElapsedSeconds(secs);
        if (analyser && samples) {
          analyser.getByteTimeDomainData(samples);
          let peak = 0;
          for (let i = 0; i < samples.length; i++) {
            const dev = Math.abs(samples[i] - 128) / 128;
            if (dev > peak) peak = dev;
          }
          if (peak > peakAudioLevelRef.current) {
            peakAudioLevelRef.current = peak;
          }
          setAudioLevel(Math.min(1, peak * 2.5));
        }
        if (secs >= MAX_RECORDING_SECONDS) {
          stopRecording();
        }
      }, 100);

      rec.start(250);
      setListening(true);
    } catch (err) {
      cleanupHardware();
      setListening(false);
      setMicError(describeMicError(err, optionsRef.current.language));
    } finally {
      startingRef.current = false;
    }
  }, [cleanupHardware, listening, stopRecording, transcribing]);

  const toggleRecording = useCallback(() => {
    if (listening) {
      stopRecording();
    } else {
      void startRecording();
    }
  }, [listening, startRecording, stopRecording]);

  return {
    listening,
    transcribing,
    elapsedSeconds,
    audioLevel,
    micError,
    setMicError,
    toggleRecording,
    stopRecording,
    cancelRecording,
  };
}
