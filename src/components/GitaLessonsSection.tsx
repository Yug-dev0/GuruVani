"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import {
  CALM_GEMINI_VOICES,
  cancelCalmSpeech,
  pauseCalmSpeech,
  resumeCalmSpeech,
  speakCalmlyAsync,
  unlockCalmAudio,
} from "@/lib/calmVoice";
import { BHAGAVAD_GITA_LESSONS, GitaParagraph } from "@/domain/gitaLessons";

interface GitaLessonsSectionProps {
  compact?: boolean;
}

function getVerseNum(para: Pick<GitaParagraph, "id" | "verseRef">): number {
  const idMatch = para.id.match(/^bg-\d+-(\d+)/);
  if (idMatch) return Number(idMatch[1]);

  const normalized = para.verseRef.replace(/[०-९]/g, (d) =>
    String(d.charCodeAt(0) - 0x0966)
  );
  const dotMatch = normalized.match(/\d+\.(\d+)/);
  if (dotMatch) return Number(dotMatch[1]);
  const anyNum = normalized.match(/(\d+)/);
  return anyNum ? Number(anyNum[1]) : 9999;
}

function findNextMissingRange(
  verses: GitaParagraph[],
  totalShlokas: number,
  batchSize = 10
): { from: number; to: number } | null {
  const have = new Set(verses.map((v) => getVerseNum(v)));
  for (let v = 1; v <= totalShlokas; v++) {
    if (!have.has(v)) {
      const to = Math.min(totalShlokas, v + batchSize - 1);
      return { from: v, to };
    }
  }
  return null;
}

export function GitaLessonsSection({ compact = false }: GitaLessonsSectionProps) {
  const [selectedChapterId, setSelectedChapterId] = useState(
    BHAGAVAD_GITA_LESSONS[0].id
  );
  const [versesByAdhyaya, setVersesByAdhyaya] = useState<
    Record<number, GitaParagraph[]>
  >({});
  const [cachedCounts, setCachedCounts] = useState<Record<number, number>>({});
  const [fromVerse, setFromVerse] = useState("1");
  const [toVerse, setToVerse] = useState("10");
  const [loadingVerses, setLoadingVerses] = useState(false);
  const [loadingFullAdhyaya, setLoadingFullAdhyaya] = useState(false);
  const [batchProgressText, setBatchProgressText] = useState<string | null>(null);
  const [verseError, setVerseError] = useState<string | null>(null);

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [speakingMode, setSpeakingMode] = useState<
    "sanskrit" | "hindi" | "both" | "overview" | null
  >(null);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [playingAll, setPlayingAll] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(0.96);
  const [selectedVoice, setSelectedVoice] = useState<string>("swara");
  const stopFlagRef = useRef(false);
  const cancelBatchLoadRef = useRef(false);

  const chapter =
    BHAGAVAD_GITA_LESSONS.find((c) => c.id === selectedChapterId) ??
    BHAGAVAD_GITA_LESSONS[0];

  const allChapterParas = useMemo(() => {
    const merged = versesByAdhyaya[chapter.adhyayaNumber] ?? chapter.paragraphs;
    return [...merged].sort((a, b) => getVerseNum(a) - getVerseNum(b));
  }, [versesByAdhyaya, chapter]);

  const loadedCount = allChapterParas.length;
  const nextMissing = useMemo(
    () => findNextMissingRange(allChapterParas, chapter.totalShlokas, 10),
    [allChapterParas, chapter.totalShlokas]
  );

  useEffect(() => {
    let active = true;
    async function hydrateAdhyaya() {
      try {
        const res = await fetch(
          `/api/gita/shloka?adhyaya=${chapter.adhyayaNumber}`,
          { cache: "no-store" }
        );
        if (!active || !res.ok) return;
        const data = (await res.json()) as {
          verses?: GitaParagraph[];
          counts?: Record<number, number>;
        };
        if (!active) return;
        if (data.verses) {
          setVersesByAdhyaya((prev) => ({
            ...prev,
            [chapter.adhyayaNumber]: data.verses!,
          }));
        }
        if (data.counts) {
          setCachedCounts(data.counts);
        }
      } catch {
        // Ignore background cache hydration errors; fallback seed verses remain visible
      }
    }
    void hydrateAdhyaya();
    return () => {
      active = false;
    };
  }, [chapter.adhyayaNumber]);

  const stopSpeech = () => {
    stopFlagRef.current = true;
    setPlayingAll(false);
    setPaused(false);
    setLoadingAudio(false);
    setSpeakingId(null);
    setSpeakingMode(null);
    cancelCalmSpeech();
  };

  useEffect(() => {
    return () => {
      cancelBatchLoadRef.current = true;
      cancelCalmSpeech();
    };
  }, []);

  const speakUtterance = async (
    text: string,
    rate: number,
    style: "sanskrit" | "hindi"
  ): Promise<void> => {
    setLoadingAudio(true);
    try {
      await speakCalmlyAsync(text, {
        langCode: "hi-IN",
        style,
        rate,
        voiceName: selectedVoice,
        shouldStop: () => stopFlagRef.current,
      });
    } finally {
      setLoadingAudio(false);
    }
  };

  const speakChapterOverview = async () => {
    unlockCalmAudio();
    stopSpeech();
    stopFlagRef.current = false;
    setSpeakingId("overview");
    setSpeakingMode("overview");
    await speakUtterance(
      `${chapter.titleHi}. ${chapter.chapterOverviewHi}`,
      speechRate,
      "hindi"
    );
    if (!stopFlagRef.current) {
      setSpeakingId(null);
      setSpeakingMode(null);
    }
  };

  const speakSinglePara = async (
    para: GitaParagraph,
    mode: "sanskrit" | "hindi" | "both"
  ) => {
    unlockCalmAudio();
    stopSpeech();
    stopFlagRef.current = false;
    setSpeakingId(para.id);
    setSpeakingMode(mode);

    if (mode === "sanskrit" || mode === "both") {
      await speakUtterance(
        para.sanskritDevanagari,
        speechRate,
        "sanskrit"
      );
    }
    if (!stopFlagRef.current && (mode === "hindi" || mode === "both")) {
      await speakUtterance(para.hindiExplanation, speechRate, "hindi");
    }

    if (!stopFlagRef.current) {
      setSpeakingId(null);
      setSpeakingMode(null);
    }
  };

  const playFullChapter = async () => {
    unlockCalmAudio();
    stopSpeech();
    stopFlagRef.current = false;
    setPlayingAll(true);

    setSpeakingId("overview");
    setSpeakingMode("overview");
    await speakUtterance(
      `${chapter.titleHi}. ${chapter.chapterOverviewHi}`,
      speechRate,
      "hindi"
    );

    for (const para of allChapterParas) {
      if (stopFlagRef.current) break;
      setSpeakingId(para.id);
      setSpeakingMode("both");
      await speakUtterance(
        para.sanskritDevanagari,
        speechRate,
        "sanskrit"
      );
      if (stopFlagRef.current) break;
      await speakUtterance(para.hindiExplanation, speechRate, "hindi");
    }

    if (!stopFlagRef.current) {
      setPlayingAll(false);
      setSpeakingId(null);
      setSpeakingMode(null);
    }
  };

  const togglePause = () => {
    if (paused) {
      resumeCalmSpeech();
      setPaused(false);
    } else {
      pauseCalmSpeech();
      setPaused(true);
    }
  };

  const fetchRange = async (fromV: number, toV: number): Promise<GitaParagraph[] | null> => {
    const res = await fetch("/api/gita/shloka", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adhyayaNumber: chapter.adhyayaNumber,
        fromVerse: fromV,
        toVerse: toV,
      }),
    });
    const data = (await res.json()) as {
      verses?: GitaParagraph[];
      counts?: Record<number, number>;
      error?: string;
    };
    if (!res.ok || !data.verses) {
      setVerseError(data.error || "Could not load shlokas.");
      return null;
    }
    setVersesByAdhyaya((prev) => ({
      ...prev,
      [chapter.adhyayaNumber]: data.verses!,
    }));
    if (data.counts) {
      setCachedCounts(data.counts);
    }
    return data.verses;
  };

  const handleLoadMoreVerses = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerseError(null);
    setLoadingVerses(true);
    try {
      const start = Math.max(1, Math.min(chapter.totalShlokas, Number(fromVerse) || 1));
      const end = Math.max(start, Math.min(chapter.totalShlokas, Number(toVerse) || start));
      await fetchRange(start, end);
      const nextStart = Math.min(chapter.totalShlokas, end + 1);
      const nextEnd = Math.min(chapter.totalShlokas, nextStart + 9);
      setFromVerse(String(nextStart));
      setToVerse(String(nextEnd));
    } catch {
      setVerseError("Network error while loading verses.");
    } finally {
      setLoadingVerses(false);
    }
  };

  const handleLoadNextTen = async () => {
    if (!nextMissing) return;
    setVerseError(null);
    setLoadingVerses(true);
    try {
      await fetchRange(nextMissing.from, nextMissing.to);
    } catch {
      setVerseError("Network error while loading next shlokas.");
    } finally {
      setLoadingVerses(false);
    }
  };

  const handleLoadFullAdhyaya = async () => {
    cancelBatchLoadRef.current = false;
    setVerseError(null);
    setLoadingFullAdhyaya(true);

    try {
      let currentList = allChapterParas;
      let range = findNextMissingRange(currentList, chapter.totalShlokas, 10);

      while (range && !cancelBatchLoadRef.current) {
        setBatchProgressText(
          `Loading Adhyaya ${chapter.adhyayaNumber} shlokas ${range.from}–${range.to} of ${chapter.totalShlokas}...`
        );
        const updated = await fetchRange(range.from, range.to);
        if (!updated) break;

        if (updated.length <= currentList.length) {
          // Safeguard to avoid infinite loop if a batch stops growing
          range = {
            from: range.to + 1,
            to: Math.min(chapter.totalShlokas, range.to + 10),
          };
          if (range.from > chapter.totalShlokas) break;
        } else {
          currentList = updated;
          range = findNextMissingRange(currentList, chapter.totalShlokas, 10);
        }
      }
    } catch {
      setVerseError("Network interruption while loading full Adhyaya.");
    } finally {
      setBatchProgressText(null);
      setLoadingFullAdhyaya(false);
    }
  };

  return (
    <section className="manuscript-card rounded-2xl p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#e4e2dc] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ecf2f0] px-3 py-1 text-xs font-semibold text-[#2f5249]">
            <BookOpen className="h-3.5 w-3.5" />
            सम्पूर्ण श्रीमद्भगवद्गीता • All 18 Adhyayas (700 Shlokas)
          </div>
          <h2 className="font-serif-display mt-2 text-2xl font-semibold text-[#1f2421]">
            Complete Bhagavad Gita Lessons (Audio &amp; Hindi Explanation)
          </h2>
          <p className="mt-1 text-xs text-[#5c635e]">
            Powered by soothing Neural Voices (Swara &amp; Madhur)—load any
            shloka range or the full Adhyaya and listen calmly in Sanskrit &amp; Hindi.
          </p>
        </div>

        {/* Sequential Audio Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value)}
            className="max-w-52 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs font-medium text-[#1f2421]"
            aria-label="Choose calm voice"
          >
            {CALM_GEMINI_VOICES.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>

          <select
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs font-semibold text-[#1f2421]"
            aria-label="Audio speed"
          >
            <option value={0.85}>Very Gentle (0.85x)</option>
            <option value={0.96}>Calm &amp; Easy (Default)</option>
            <option value={1.06}>Slightly Brisk (1.06x)</option>
          </select>

          {!playingAll ? (
            <button
              type="button"
              onClick={() => void playFullChapter()}
              className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              {loadingAudio ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Play Adhyaya {chapter.adhyayaNumber} ({loadedCount} loaded)
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={togglePause}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f5249] bg-[#ecf2f0] px-3.5 py-2 text-xs font-semibold text-[#2f5249]"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
                {paused ? "Resume" : "Pause"}
              </button>
              <button
                type="button"
                onClick={stopSpeech}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#9b4a4a]/40 bg-[#fbf3f3] px-3.5 py-2 text-xs font-semibold text-[#9b4a4a]"
              >
                <Square className="h-3.5 w-3.5" />
                Stop
              </button>
            </>
          )}
        </div>
      </div>

      {/* All 18 Adhyayas Grid Selector */}
      <div className="mt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5c635e]">
            Select Any Adhyaya (1 – 18)
          </p>
          {compact && (
            <Link
              href="/gita"
              className="text-xs font-semibold text-[#2f5249] hover:underline"
            >
              Open Full-Screen Gita Studio →
            </Link>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-9">
          {BHAGAVAD_GITA_LESSONS.map((ch) => {
            const active = ch.id === chapter.id;
            const chLoaded =
              versesByAdhyaya[ch.adhyayaNumber]?.length ??
              cachedCounts[ch.adhyayaNumber] ??
              ch.paragraphs.length;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  cancelBatchLoadRef.current = true;
                  stopSpeech();
                  setSelectedChapterId(ch.id);
                  setFromVerse("1");
                  setToVerse(String(Math.min(10, ch.totalShlokas)));
                  setVerseError(null);
                  setBatchProgressText(null);
                }}
                className={`rounded-xl px-2.5 py-2 text-center text-xs font-semibold transition ${
                  active
                    ? "bg-[#2f5249] text-white"
                    : "border border-[#e4e2dc] bg-[#f7f6f2] text-[#5c635e] hover:bg-[#f1efea] hover:text-[#1f2421]"
                }`}
              >
                <div>Adh. {ch.adhyayaNumber}</div>
                <div
                  className={`text-[10px] font-normal ${
                    active ? "text-[#d5e3de]" : "text-[#8a908b]"
                  }`}
                >
                  {chLoaded}/{ch.totalShlokas} verses
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Chapter Overview (With Audio Playback) */}
      <div
        className={`mt-4 rounded-2xl border p-4 transition ${
          speakingId === "overview"
            ? "border-[#2f5249] bg-[#ecf2f0]/60"
            : "border-[#e4e2dc] bg-[#f7f6f2]"
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-devanagari text-sm font-semibold text-[#2f5249]">
              {chapter.titleSanskrit} • ({loadedCount} of {chapter.totalShlokas}{" "}
              श्लोक loaded)
            </p>
            <p className="font-devanagari mt-0.5 text-base font-semibold text-[#1f2421]">
              {chapter.titleHi} — {chapter.titleEn}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void speakChapterOverview()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#2f5249] hover:bg-[#ecf2f0]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Hear Chapter Summary (Hindi)
            </button>
            {speakingId === "overview" && (
              <button
                type="button"
                onClick={stopSpeech}
                className="rounded-xl border border-[#9b4a4a]/40 bg-[#fbf3f3] px-2.5 py-1.5 text-xs font-semibold text-[#9b4a4a]"
              >
                Stop
              </button>
            )}
          </div>
        </div>
        <p className="font-devanagari mt-2 text-sm leading-relaxed text-[#1f2421]">
          {chapter.chapterOverviewHi}
        </p>
        <p className="mt-1 text-xs text-[#5c635e]">{chapter.themeEn}</p>
      </div>

      {/* Verse Fetcher Controls (Range + Quick Next 10 + Load Full Adhyaya) */}
      <div className="mt-4 space-y-3 rounded-2xl border border-[#e4e2dc] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-xs text-[#5c635e]">
            <span className="font-semibold text-[#1f2421]">
              Shlokas of Adhyaya {chapter.adhyayaNumber} ({loadedCount}/
              {chapter.totalShlokas} saved):
            </span>{" "}
            Fetched verses save permanently so every Adhyaya is always ready to read and listen.
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {nextMissing ? (
              <>
                <button
                  type="button"
                  disabled={loadingVerses || loadingFullAdhyaya}
                  onClick={() => void handleLoadNextTen()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2f5249] bg-[#ecf2f0] px-3.5 py-1.5 text-xs font-semibold text-[#2f5249] hover:bg-[#dce8e4] disabled:opacity-60"
                >
                  {loadingVerses && !loadingFullAdhyaya ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  Load Verses {nextMissing.from}–{nextMissing.to}
                </button>

                {!loadingFullAdhyaya ? (
                  <button
                    type="button"
                    disabled={loadingVerses}
                    onClick={() => void handleLoadFullAdhyaya()}
                    className="calm-primary-btn inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Load Full Adhyaya (All {chapter.totalShlokas})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      cancelBatchLoadRef.current = true;
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#9b4a4a]/40 bg-[#fbf3f3] px-3.5 py-1.5 text-xs font-semibold text-[#9b4a4a]"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    Pause Loading
                  </button>
                )}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#edf4f0] px-3 py-1 text-xs font-semibold text-[#2e6b4e]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                All {chapter.totalShlokas} Shlokas Loaded
              </span>
            )}
          </div>
        </div>

        <form
          onSubmit={handleLoadMoreVerses}
          className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e4e2dc] pt-3"
        >
          <span className="text-xs text-[#5c635e]">
            Or jump to a custom verse range (1–{chapter.totalShlokas}):
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs text-[#5c635e]">From</label>
            <input
              type="number"
              min={1}
              max={chapter.totalShlokas}
              value={fromVerse}
              onChange={(e) => setFromVerse(e.target.value)}
              className="w-16 rounded-lg border border-[#e4e2dc] bg-[#f7f6f2] px-2.5 py-1.5 text-xs font-semibold"
            />
            <label className="text-xs text-[#5c635e]">To</label>
            <input
              type="number"
              min={1}
              max={chapter.totalShlokas}
              value={toVerse}
              onChange={(e) => setToVerse(e.target.value)}
              className="w-16 rounded-lg border border-[#e4e2dc] bg-[#f7f6f2] px-2.5 py-1.5 text-xs font-semibold"
            />
            <button
              type="submit"
              disabled={loadingVerses || loadingFullAdhyaya}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-1.5 text-xs font-semibold text-[#1f2421] hover:border-[#2f5249] disabled:opacity-60"
            >
              {loadingVerses ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5 text-[#2f5249]" />
              )}
              Load Range
            </button>
          </div>
        </form>

        {batchProgressText && (
          <div className="flex items-center gap-2 rounded-xl border border-[#2f5249]/20 bg-[#ecf2f0]/60 px-3 py-2 text-xs font-medium text-[#2f5249]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{batchProgressText}</span>
          </div>
        )}

        {allChapterParas.length > 3 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#e4e2dc] pt-2.5">
            <span className="mr-1 text-[11px] font-semibold text-[#5c635e]">
              Jump to:
            </span>
            {allChapterParas.map((p) => {
              const num = getVerseNum(p);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() =>
                    document
                      .getElementById(`gita-verse-${p.id}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "nearest" })
                  }
                  className="rounded-md border border-[#e4e2dc] bg-[#f7f6f2] px-2 py-0.5 text-[11px] font-medium text-[#2f5249] hover:border-[#2f5249] hover:bg-[#ecf2f0]"
                >
                  {chapter.adhyayaNumber}.{num}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {verseError && (
        <p className="mt-2 text-xs font-medium text-[#9b4a4a]">{verseError}</p>
      )}

      {/* Paragraph / Shloka Cards — ALWAYS show all loaded verses in ascending order */}
      <div
        className={`mt-4 space-y-4 ${
          compact && allChapterParas.length > 4
            ? "max-h-[760px] overflow-y-auto pr-1"
            : ""
        }`}
      >
        {allChapterParas.map((para) => {
          const isSpeaking = speakingId === para.id;
          return (
            <div
              key={para.id}
              id={`gita-verse-${para.id}`}
              className={`rounded-2xl border p-5 transition ${
                isSpeaking
                  ? "border-[#2f5249] bg-[#ecf2f0]/50"
                  : "border-[#e4e2dc] bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e2dc] pb-3">
                <span className="font-devanagari rounded-full border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-0.5 text-xs font-semibold text-[#2f5249]">
                  {para.verseRef}
                  {isSpeaking && speakingMode
                    ? loadingAudio
                      ? " • Preparing calm audio..."
                      : ` • Speaking (${speakingMode})`
                    : ""}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void speakSinglePara(para, "sanskrit")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-1.5 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#2f5249]" />
                    Hear Sanskrit
                  </button>
                  <button
                    type="button"
                    onClick={() => void speakSinglePara(para, "hindi")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-1.5 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#2f5249]" />
                    Hear Hindi Explanation
                  </button>
                  <button
                    type="button"
                    onClick={() => void speakSinglePara(para, "both")}
                    className="calm-primary-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Hear Both
                  </button>
                  {isSpeaking && (
                    <button
                      type="button"
                      onClick={stopSpeech}
                      className="rounded-xl border border-[#9b4a4a]/40 bg-[#fbf3f3] px-2.5 py-1.5 text-xs font-semibold text-[#9b4a4a]"
                    >
                      Stop
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <p className="font-devanagari whitespace-pre-line text-lg font-semibold leading-relaxed text-[#1f2421]">
                  {para.sanskritDevanagari}
                </p>
                <p className="whitespace-pre-line text-xs italic text-[#2f5249]">
                  {para.transliteration}
                </p>

                {para.wordMeaningsHi && (
                  <div className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-3 text-xs text-[#5c635e]">
                    <span className="font-devanagari font-semibold text-[#1f2421]">
                      शब्दार्थ:{" "}
                    </span>
                    <span className="font-devanagari">{para.wordMeaningsHi}</span>
                  </div>
                )}

                <div className="rounded-xl border border-[#2f5249]/20 bg-[#ecf2f0]/40 p-4">
                  <p className="font-devanagari text-xs font-semibold uppercase text-[#2f5249]">
                    हिन्दी भावार्थ एवं व्याख्या (Hindi Explanation)
                  </p>
                  <p className="font-devanagari mt-1.5 text-sm leading-relaxed text-[#1f2421]">
                    {para.hindiExplanation}
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-[#5c635e]">
                  <span className="font-semibold text-[#1f2421]">
                    English Meaning:
                  </span>{" "}
                  {para.englishTranslation}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
