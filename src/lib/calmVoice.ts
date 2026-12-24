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

let playbackGeneration = 0;
let activeFetchAbort: AbortController | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;
let activeResolve: (() => void) | null = null;
const memoryAudioCache = new Map<string, string>();

export function formatForCalmSpeech(text: string): string {
  return text
    .replace(/॥/g, ". ")
    .replace(/।/g, ", ")
    .replace(/\n+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function cancelCalmSpeech(): void {
  playbackGeneration += 1;
  if (activeFetchAbort) {
    activeFetchAbort.abort();
    activeFetchAbort = null;
  }
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl.onended = null;
    activeAudioEl.onerror = null;
    activeAudioEl = null;
  }
  if (activeObjectUrl && !Array.from(memoryAudioCache.values()).includes(activeObjectUrl)) {
    URL.revokeObjectURL(activeObjectUrl);
  }
  activeObjectUrl = null;
  if (activeResolve) {
    activeResolve();
    activeResolve = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function pauseCalmSpeech(): void {
  if (activeAudioEl && !activeAudioEl.paused) {
    activeAudioEl.pause();
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.pause();
  }
}

export function resumeCalmSpeech(): void {
  if (activeAudioEl && activeAudioEl.paused) {
    void activeAudioEl.play().catch(() => undefined);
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
    memoryAudioCache.set(key, url);
    return url;
  } catch {
    return null;
  }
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
    const utter = new SpeechSynthesisUtterance(formatForCalmSpeech(text));
    utter.lang = langCode;
    utter.rate = Math.min(0.95, Math.max(0.7, rate));
    utter.pitch = 0.86;
    utter.volume = 0.8;
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
  });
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
  const controller = new AbortController();
  activeFetchAbort = controller;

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

  const audioUrl = await fetchNeuralAudioUrl(
    clean,
    voiceName,
    style,
    controller.signal
  );
  if (activeFetchAbort === controller) {
    activeFetchAbort = null;
  }
  if (myGen !== playbackGeneration || options?.shouldStop?.()) return;

  if (audioUrl && typeof Audio !== "undefined") {
    return new Promise((resolve) => {
      // Defensive single-voice guard right before starting Audio playback
      if (activeAudioEl) {
        activeAudioEl.pause();
        activeAudioEl.onended = null;
        activeAudioEl.onerror = null;
        activeAudioEl = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }

      const audio = new Audio(audioUrl);
      audio.playbackRate = Math.min(1.15, Math.max(0.88, rate));
      audio.volume = 0.9;
      activeAudioEl = audio;
      activeObjectUrl = audioUrl;
      activeResolve = resolve;

      const finish = () => {
        if (activeAudioEl === audio) {
          activeAudioEl = null;
          activeResolve = null;
        }
        resolve();
      };

      audio.onended = finish;
      audio.onerror = () => {
        finish();
      };
      audio.play().catch(() => {
        finish();
      });
    });
  }

  if (myGen !== playbackGeneration || options?.shouldStop?.()) return;
  return fallbackBrowserSpeakAsync(clean, langCode, rate, options?.shouldStop);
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
