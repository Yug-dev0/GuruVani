"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Loader2,
  Mic,
  Square,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  cancelCalmSpeech,
  speakCalmlyAsync,
  unlockCalmAudio,
} from "@/lib/calmVoice";
import {
  formatMicDuration,
  useCalmMicRecorder,
} from "@/lib/useCalmMicRecorder";
import { safeReadJsonResponse } from "@/lib/clientUploadPrep";
import { Chapter, VoiceSession } from "@/domain/types";
import { useGuru } from "@/context/GuruContext";

export default function VerbalTutorPage() {
  const { language } = useGuru();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");
  const [sessions, setSessions] = useState<VoiceSession[]>([]);
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [micLang, setMicLang] = useState<"hi-IN" | "en-IN">("hi-IN");
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [loadingChat, setLoadingChat] = useState(true);
  const [chatError, setChatError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [chRes, sRes] = await Promise.all([
          fetch("/api/chapters", { cache: "no-store" }),
          fetch("/api/tutor/chat", { cache: "no-store" }),
        ]);
        if (!active) return;
        if (chRes.ok) {
          const d = (await chRes.json()) as { chapters: Chapter[] };
          setChapters(d.chapters || []);
          if (d.chapters?.length && !selectedChapterId) {
            setSelectedChapterId(d.chapters[0].id);
          }
        }
        if (sRes.ok) {
          const d = (await sRes.json()) as { sessions: VoiceSession[] };
          setSessions(d.sessions || []);
          setChatError(null);
        } else {
          const errData = (await sRes.json().catch(() => ({}))) as { error?: string };
          setChatError(
            errData.error ||
              "Could not load Verbal Acharya conversation history."
          );
        }
      } catch {
        if (active) {
          setChatError("Unable to reach Verbal Acharya server right now.");
        }
      } finally {
        if (active) setLoadingChat(false);
      }
    }
    void load();
    return () => {
      active = false;
      cancelCalmSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeSession =
    sessions.find((s) =>
      selectedChapterId ? s.chapterId === selectedChapterId : !s.chapterId
    ) ?? sessions[0];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.turns.length]);

  const speakReply = async (turnId: string, text: string, lang: "en" | "hi") => {
    unlockCalmAudio();
    if (speakingTurnId === turnId) {
      cancelCalmSpeech();
      setSpeakingTurnId(null);
      return;
    }

    const hasDevanagari = /[\u0900-\u097F]/.test(text);
    const style = hasDevanagari ? "hindi" : lang === "hi" ? "hindi" : "english";

    setSpeakingTurnId(turnId);
    try {
      await speakCalmlyAsync(text, {
        langCode: hasDevanagari || lang === "hi" ? "hi-IN" : "en-IN",
        style,
        rate: 0.96,
      });
    } finally {
      setSpeakingTurnId((prev) => (prev === turnId ? null : prev));
    }
  };

  const sendMessage = async (textToSend: string) => {
    const msg = textToSend.trim();
    if (!msg || sending) return;
    unlockCalmAudio();
    setSending(true);
    setChatError(null);
    setInputText("");

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          chapterId: selectedChapterId || undefined,
          language,
        }),
      });
      const parsed = await safeReadJsonResponse<{
        session?: VoiceSession;
        error?: string;
      }>(res);

      if (parsed.ok && parsed.data?.session) {
        const updatedSession = parsed.data.session;
        setSessions((prev) => {
          const exists = prev.some((s) => s.id === updatedSession.id);
          return exists
            ? prev.map((s) => (s.id === updatedSession.id ? updatedSession : s))
            : [updatedSession, ...prev];
        });
        const lastTurn = updatedSession.turns[updatedSession.turns.length - 1];
        if (autoSpeak && lastTurn?.role === "acharya") {
          const spoken = lastTurn.sanskritQuote
            ? `${lastTurn.text} ${lastTurn.sanskritQuote}`
            : lastTurn.text;
          void speakReply(lastTurn.id, spoken, language);
        }
      } else {
        setInputText((prev) => prev || msg);
        setChatError(
          parsed.errorMessage ||
            `Could not send your message to Acharya (HTTP ${res.status}).`
        );
      }
    } catch {
      setInputText((prev) => prev || msg);
      setChatError("Network error while contacting Verbal Acharya.");
    } finally {
      setSending(false);
    }
  };

  const selectedChapter = chapters.find((c) => c.id === selectedChapterId);

  const {
    listening,
    transcribing,
    elapsedSeconds,
    audioLevel,
    micError,
    setMicError,
    toggleRecording,
    cancelRecording,
  } = useCalmMicRecorder({
    micLang,
    language,
    contextHint: selectedChapter
      ? `Sanskrit chapter: ${selectedChapter.title}`
      : "Sanskrit, Hindi, or English study question",
    onLivePreview: (preview) => {
      setInputText(preview);
    },
    onTranscript: async (spokenText) => {
      setInputText(spokenText);
      await sendMessage(spokenText);
    },
  });

  const starterPrompts =
    language === "hi"
      ? [
          "इस अध्याय का पहला श्लोक सरल हिन्दी में समझाइए।",
          "सन्धि-विच्छेद का अभ्यास कराइए।",
          "मेरा उच्चारण सुनकर जाँच कीजिए।",
        ]
      : [
          "Explain the first shloka of this chapter step by step.",
          "Quiz me verbally on Sandhi and Vibhakti.",
          "Teach me how to pronounce the verses slowly.",
        ];

  return (
    <div className="space-y-5">
      <section className="manuscript-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-[#e4e2dc] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2f5249]">
              {language === "hi"
                ? "जीवन्त मौखिक संस्कृत संवाद"
                : "Two-Way Voice & Spoken Sanskrit"}
            </p>
            <h1 className="font-serif-display mt-1 text-2xl font-semibold text-[#1f2421]">
              {language === "hi"
                ? "मौखिक आचार्य स्टूडियो"
                : "Verbal Acharya Studio"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs font-medium text-[#1f2421] outline-none focus:border-[#2f5249]"
            >
              <option value="">General Sanskrit Practice</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setAutoSpeak((v) => !v);
                setSpeakingTurnId(null);
                cancelCalmSpeech();
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                autoSpeak
                  ? "border-[#2f5249]/30 bg-[#ecf2f0] text-[#2f5249]"
                  : "border-[#e4e2dc] bg-[#f7f6f2] text-[#5c635e]"
              }`}
            >
              {autoSpeak ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              {autoSpeak
                ? language === "hi"
                  ? "आवाज़ चालू"
                  : "Voice On"
                : language === "hi"
                ? "आवाज़ बन्द"
                : "Muted"}
            </button>
          </div>
        </div>

        <div className="mt-4 h-[380px] space-y-3 overflow-y-auto rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2]/70 p-4">
          {loadingChat ? (
            <div className="flex h-full items-center justify-center gap-2 text-xs text-[#5c635e]">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>
                {language === "hi"
                  ? "आचार्य संवाद कक्ष खुल रहा है..."
                  : "Opening Verbal Acharya Studio..."}
              </span>
            </div>
          ) : !activeSession || activeSession.turns.length === 0 ? (
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl border border-[#e4e2dc] bg-white px-4 py-3 text-sm text-[#1f2421]">
                <p className="leading-relaxed">
                  {language === "hi"
                    ? `नमस्ते! मैं आपका संस्कृत आचार्य हूँ। आज हम ${
                        selectedChapter?.title || "संस्कृत पाठ"
                      } का अभ्यास करेंगे। नीचे 'माइक से बोलें' दबाकर बोलें या अपना प्रश्न लिखें।`
                    : `Namaste! I am your Sanskrit Acharya. Today we can practice ${
                        selectedChapter?.title || "your Sanskrit lesson"
                      }. Click "Speak to Acharya" below or type your question in English, Hindi, or Sanskrit.`}
                </p>
                <div className="mt-2 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2">
                  <p className="font-devanagari text-sm font-semibold text-[#2f5249]">
                    अभ्यासात् जायते सिद्धिः।
                  </p>
                  <p className="text-[11px] italic text-[#5c635e]">
                    abhyasat jayate siddhih
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          {activeSession?.turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex ${
                turn.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  turn.role === "user"
                    ? "bg-[#2f5249] text-white"
                    : "border border-[#e4e2dc] bg-white text-[#1f2421]"
                }`}
              >
                <p className="leading-relaxed">{turn.text}</p>
                {turn.sanskritQuote && (
                  <div className="mt-2 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2">
                    <p className="font-devanagari text-sm font-semibold text-[#2f5249]">
                      {turn.sanskritQuote}
                    </p>
                    {turn.transliteration && (
                      <p className="text-[11px] italic text-[#5c635e]">
                        {turn.transliteration}
                      </p>
                    )}
                  </div>
                )}
                {turn.role === "acharya" && (
                  <button
                    type="button"
                    onClick={() =>
                      void speakReply(
                        turn.id,
                        turn.sanskritQuote
                          ? `${turn.text} ${turn.sanskritQuote}`
                          : turn.text,
                        turn.language
                      )
                    }
                    className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#2f5249] hover:underline"
                  >
                    {speakingTurnId === turn.id ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    {speakingTurnId === turn.id
                      ? language === "hi"
                        ? "आवाज़ रोकें"
                        : "Stop Audio"
                      : language === "hi"
                      ? "दोबारा सुनें"
                      : "Replay Audio"}
                  </button>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {starterPrompts.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => void sendMessage(p)}
              className="rounded-full border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-1.5 text-xs font-medium text-[#5c635e] hover:border-[#2f5249] hover:text-[#1f2421]"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={micLang}
            onChange={(e) => setMicLang(e.target.value as "hi-IN" | "en-IN")}
            className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-3 text-xs font-semibold text-[#1f2421]"
            aria-label="Mic language"
          >
            <option value="hi-IN">Mic: Sanskrit / हिन्दी</option>
            <option value="en-IN">Mic: English</option>
          </select>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={sending || transcribing}
              onClick={toggleRecording}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold text-white transition ${
                listening
                  ? "bg-[#9b4a4a] hover:bg-[#863d3d]"
                  : "calm-primary-btn"
              } disabled:opacity-50`}
            >
              {transcribing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {language === "hi"
                    ? "सुनकर समझ रहा हूँ..."
                    : "Understanding Voice..."}
                </>
              ) : listening ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {language === "hi"
                      ? `भेजें (${formatMicDuration(elapsedSeconds)})`
                      : `Done & Send (${formatMicDuration(elapsedSeconds)})`}
                  </span>
                  <span
                    className="ml-1 inline-flex h-2 w-8 overflow-hidden rounded-full bg-white/25"
                    aria-hidden="true"
                  >
                    <span
                      className="h-full rounded-full bg-white transition-all duration-75"
                      style={{ width: `${Math.max(15, Math.round(audioLevel * 100))}%` }}
                    />
                  </span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  {language === "hi" ? "माइक से बोलें" : "Speak to Acharya"}
                </>
              )}
            </button>

            {listening && (
              <button
                type="button"
                onClick={cancelRecording}
                title={language === "hi" ? "रद्द करें" : "Cancel recording"}
                className="inline-flex items-center justify-center rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-3 text-[#5c635e] transition hover:border-[#9b4a4a] hover:text-[#9b4a4a]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(inputText);
            }}
            className="flex flex-1 gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                listening
                  ? language === "hi"
                    ? "बोलिए... समाप्त होने पर ऊपर 'भेजें' दबाएँ"
                    : "Listening cleanly... click 'Done & Send' when finished"
                  : language === "hi"
                  ? "बोलें या अपना प्रश्न लिखें..."
                  : "Speak via mic or type your Sanskrit question..."
              }
              className="flex-1 rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] px-4 py-3 text-sm text-[#1f2421] outline-none focus:border-[#2f5249] focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || transcribing || !inputText.trim()}
              className="inline-flex items-center justify-center rounded-2xl bg-[#1f2421] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#333a35] disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>

        {(micError || chatError) && (
          <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-[#e2c2bf] bg-[#fdf4f3] px-3.5 py-2.5 text-xs text-[#8f3f39]">
            <p>{micError || chatError}</p>
            <button
              type="button"
              onClick={() => {
                setMicError(null);
                setChatError(null);
              }}
              className="shrink-0 font-semibold hover:underline"
            >
              {language === "hi" ? "बन्द करें" : "Dismiss"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
