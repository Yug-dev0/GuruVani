"use client";

export interface CalmVoiceProfile {
  id: string;
  label: string;
}

export const CALM_GEMINI_VOICES: CalmVoiceProfile[] = [
  { id: "swara", label: "Swara — Soft & Soothing (Default)" },
  { id: "madhur", label: "Madhur — Calm Guru Voice" },
  { id: "neerja", label: "Neerja — Gentle English" },
  { id: "prabhat", label: "Prabhat — Calm English" },
];

// Tiny 44-byte valid silent WAV used to unlock HTMLAudioElement inside user gestures
const SILENT_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

let playbackGeneration = 0;
let activeFetchAbort: AbortController | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let activeResolve: (() => void) | null = null;
const memoryAudioCache = new Map<string, string>();
const MAX_AUDIO_CACHE_ENTRIES = 60;

function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
  }
  return sharedAudioEl;
}

/**
 * Call synchronously inside click/tap/submit handlers so Safari & Chrome retain
 * autoplay permission for the spoken reply that arrives after async AI fetches.
 */
export function unlockCalmAudio(): void {
  const el = getSharedAudioElement();
  if (!el) return;
  try {
    if (!el.src || el.paused) {
      const prevSrc = el.src;
      el.src = SILENT_WAV_DATA_URI;
      el.volume = 0;
      const p = el.play();
      if (p) {
        void p
          .then(() => {
            if (el.src === SILENT_WAV_DATA_URI) {
              el.pause();
              el.currentTime = 0;
              if (prevSrc && prevSrc !== SILENT_WAV_DATA_URI) {
                el.src = prevSrc;
              }
            }
          })
          .catch(() => undefined);
      }
    }
  } catch {
    // Ignore unlock failures on restricted environments
  }
}

export function formatForCalmSpeech(text: string): string {
  return text
    .replace(/॥/g, ". ")
    .replace(/।/g, ", ")
    .replace(/\n+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function splitSpeechChunks(text: string, maxLen = 1400): string[] {
  const clean = text.trim();
  if (clean.length <= maxLen) return [clean];

  const sentences = clean.split(/(?<=[।॥.!?;\n])\s+/);
  const chunks: string[] = [];
  let buf = "";

  for (const s of sentences) {
    if (!s.trim()) continue;
    if (buf.length + s.length + 1 <= maxLen) {
      buf = buf ? `${buf} ${s}` : s;
    } else {
      if (buf) chunks.push(buf);
      if (s.length <= maxLen) {
        buf = s;
      } else {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen));
        }
        buf = "";
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks.length ? chunks : [clean.slice(0, maxLen)];
}

export function cancelCalmSpeech(): void {
  playbackGeneration += 1;
  if (activeFetchAbort) {
    activeFetchAbort.abort();
    activeFetchAbort = null;
  }
  if (sharedAudioEl) {
    sharedAudioEl.pause();
    sharedAudioEl.onended = null;
    sharedAudioEl.onerror = null;
    try {
      sharedAudioEl.currentTime = 0;
    } catch {
      // Ignore seek error on empty src
    }
  }
  if (activeResolve) {
    activeResolve();
    activeResolve = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function pauseCalmSpeech(): void {
  if (sharedAudioEl && !sharedAudioEl.paused) {
    sharedAudioEl.pause();
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.pause();
  }
}

export function resumeCalmSpeech(): void {
  if (sharedAudioEl && sharedAudioEl.paused && sharedAudioEl.src) {
    void sharedAudioEl.play().catch(() => undefined);
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.resume();
  }
}

async function fetchNeuralAudioUrl(
  text: string,
  voiceName: string,
  style: "sanskrit" | "hindi" | "english",
  signal?: AbortSignal
): Promise<string | null> {
  const key = `${voiceName}:${style}:${text}`;
  const cached = memoryAudioCache.get(key);
  if (cached) return cached;

  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceName, style }),
      signal,
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    if (blob.size < 100) return null;
    const url = URL.createObjectURL(blob);

    if (memoryAudioCache.size >= MAX_AUDIO_CACHE_ENTRIES) {
      const oldestKey = memoryAudioCache.keys().next().value;
      if (oldestKey) {
        const oldUrl = memoryAudioCache.get(oldestKey);
        memoryAudioCache.delete(oldestKey);
        if (oldUrl && sharedAudioEl?.src !== oldUrl) {
          URL.revokeObjectURL(oldUrl);
        }
      }
    }
    memoryAudioCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

function pickBrowserVoice(langCode: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const prefix = langCode.split("-")[0].toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
    null
  );
}

function fallbackBrowserSpeakAsync(
  text: string,
  langCode: string,
  rate: number,
  shouldStop?: () => boolean
): Promise<void> {
  return new Promise((resolve) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      shouldStop?.()
    ) {
      resolve();
      return;
    }

    const pieces = splitSpeechChunks(formatForCalmSpeech(text), 180);
    const chosenVoice = pickBrowserVoice(langCode);
    let idx = 0;

    const speakNext = () => {
      if (shouldStop?.() || idx >= pieces.length) {
        resolve();
        return;
      }
      const utter = new SpeechSynthesisUtterance(pieces[idx]);
      idx += 1;
      utter.lang = langCode;
      if (chosenVoice) utter.voice = chosenVoice;
      utter.rate = Math.min(1.05, Math.max(0.65, rate));
      utter.pitch = 0.92;
      utter.volume = 0.85;
      utter.onend = speakNext;
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  });
}

function mapNeuralPlaybackRate(requestedRate: number): number {
  // Server EdgeTTS already applies -8% calming prosody.
  // Keep default (~0.92–0.98) at crisp 1.0x while allowing Slow (0.62) to play genuinely slowly.
  if (requestedRate <= 0.72) return 0.74;
  if (requestedRate <= 0.86) return 0.86;
  if (requestedRate >= 1.04) return Math.min(1.15, requestedRate);
  return 1.0;
}

async function playSingleNeuralChunk(
  chunkText: string,
  voiceName: string,
  style: "sanskrit" | "hindi" | "english",
  langCode: string,
  rate: number,
  myGen: number,
  shouldStop?: () => boolean
): Promise<void> {
  if (myGen !== playbackGeneration || shouldStop?.()) return;

  const controller = new AbortController();
  activeFetchAbort = controller;

  const audioUrl = await fetchNeuralAudioUrl(
    chunkText,
    voiceName,
    style,
    controller.signal
  );
  if (activeFetchAbort === controller) {
    activeFetchAbort = null;
  }
  if (myGen !== playbackGeneration || shouldStop?.()) return;

  const audio = getSharedAudioElement();
  if (audioUrl && audio) {
    const played = await new Promise<boolean>((resolve) => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.src = audioUrl;
      audio.playbackRate = mapNeuralPlaybackRate(rate);
      audio.volume = 0.92;

      const finish = (ok: boolean) => {
        if (activeResolve) {
          activeResolve = null;
        }
        audio.onended = null;
        audio.onerror = null;
        resolve(ok);
      };

      activeResolve = () => finish(true);
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.play().catch(() => finish(false));
    });

    if (played || myGen !== playbackGeneration || shouldStop?.()) {
      return;
    }
  }

  if (myGen !== playbackGeneration || shouldStop?.()) return;
  await fallbackBrowserSpeakAsync(chunkText, langCode, rate, shouldStop);
}

export async function speakCalmlyAsync(
  text: string,
  options?: {
    langCode?: string;
    style?: "sanskrit" | "hindi" | "english";
    rate?: number;
    pitch?: number;
    volume?: number;
    voiceName?: string;
    cancelExisting?: boolean;
    shouldStop?: () => boolean;
  }
): Promise<void> {
  const clean = text.trim();
  if (!clean || options?.shouldStop?.()) return;

  if (options?.cancelExisting !== false) {
    cancelCalmSpeech();
  }
  const myGen = playbackGeneration;

  const langCode = options?.langCode ?? "hi-IN";
  const style =
    options?.style ?? (langCode.startsWith("en") ? "english" : "hindi");
  const voiceName =
    options?.voiceName && options.voiceName !== "auto"
      ? options.voiceName
      : style === "english"
      ? "neerja"
      : "swara";
  const rate = options?.rate ?? 0.96;

  const chunks = splitSpeechChunks(clean, 1400);
  for (const chunk of chunks) {
    if (myGen !== playbackGeneration || options?.shouldStop?.()) break;
    await playSingleNeuralChunk(
      chunk,
      voiceName,
      style,
      langCode,
      rate,
      myGen,
      options?.shouldStop
    );
  }
}

export function speakCalmly(
  text: string,
  options?: {
    langCode?: string;
    style?: "sanskrit" | "hindi" | "english";
    rate?: number;
    pitch?: number;
    volume?: number;
    voiceName?: string;
    cancelExisting?: boolean;
  }
): void {
  void speakCalmlyAsync(text, options);
}
