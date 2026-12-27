"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  FileText,
  Image as ImageIcon,
  Languages,
  Loader2,
  RefreshCw,
  Trash2,
  Volume2,
} from "lucide-react";
import { speakCalmly, unlockCalmAudio } from "@/lib/calmVoice";
import { safeReadJsonResponse } from "@/lib/clientUploadPrep";
import { Chapter, TeachingLanguage } from "@/domain/types";
import { useGuru } from "@/context/GuruContext";
import { ChapterSummarizerCard } from "@/components/ChapterSummarizerCard";
import { LessonPlayer } from "@/components/LessonPlayer";

export default function ChaptersPage() {
  const { language, refreshNotifications } = useGuru();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<
    "summary" | "shlokas" | "lessons" | "source"
  >("summary");
  const [summaryLangOverride, setSummaryLangOverride] =
    useState<TeachingLanguage | null>(null);
  const summaryLang = summaryLangOverride ?? language;
  const [loading, setLoading] = useState(true);
  const [summarizing, setSummarizing] = useState(false);
  const [deepExplaining, setDeepExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/chapters", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { chapters: Chapter[] };
        const list = data.chapters || [];
        setChapters(list);
        if (list.length > 0) {
          setSelectedId((prev) => prev || list[0].id);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const selectedChapter =
    chapters.find((c) => c.id === selectedId) ?? chapters[0] ?? null;

  const handleChaptersCreated = (created: Chapter[]) => {
    setChapters((prev) => [...created, ...prev]);
    if (created[0]) setSelectedId(created[0].id);
    setActiveTab("shlokas");
    void refreshNotifications();
  };

  const handleSwitchSummaryLang = async (
    targetLang: TeachingLanguage,
    forceRegenerate = false
  ) => {
    setSummaryLangOverride(targetLang);
    if (!selectedChapter) return;
    if (!forceRegenerate && selectedChapter.summaries[targetLang]) return;

    setSummarizing(true);
    try {
      const res = await fetch(
        `/api/chapters/${selectedChapter.id}/summarize`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ language: targetLang, forceRegenerate }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { chapter: Chapter };
        setChapters((prev) =>
          prev.map((c) => (c.id === data.chapter.id ? data.chapter : c))
        );
      }
    } finally {
      setSummarizing(false);
    }
  };

  const handleToggleLesson = async (lessonId: string, completed: boolean) => {
    if (!selectedChapter) return;
    const res = await fetch(`/api/chapters/${selectedChapter.id}/lesson`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId, completed }),
    });
    if (res.ok) {
      const data = (await res.json()) as { chapter: Chapter };
      setChapters((prev) =>
        prev.map((c) => (c.id === data.chapter.id ? data.chapter : c))
      );
    }
  };

  const handleDeleteChapter = async (id: string) => {
    const res = await fetch(`/api/chapters/${id}`, { method: "DELETE" });
    if (res.ok) {
      const remaining = chapters.filter((c) => c.id !== id);
      setChapters(remaining);
      setSelectedId(remaining[0]?.id ?? "");
    }
  };

  const handleDeepExplain = async () => {
    if (!selectedChapter) return;
    setDeepExplaining(true);
    setExplainError(null);
    try {
      const res = await fetch(`/api/chapters/${selectedChapter.id}/explain`, {
        method: "POST",
      });
      const parsed = await safeReadJsonResponse<{
        chapter?: Chapter;
        error?: string;
      }>(res);
      if (!parsed.ok || !parsed.data?.chapter) {
        setExplainError(
          parsed.errorMessage || "Could not generate full chapter explanation."
        );
        return;
      }
      const updatedChapter = parsed.data.chapter;
      setChapters((prev) =>
        prev.map((c) => (c.id === updatedChapter.id ? updatedChapter : c))
      );
    } catch {
      setExplainError("Network error while generating chapter explanation.");
    } finally {
      setDeepExplaining(false);
    }
  };

  const speakSanskrit = (text: string, langHint: "hi" | "en" = "hi") => {
    unlockCalmAudio();
    speakCalmly(text, {
      langCode: langHint === "hi" ? "hi-IN" : "en-IN",
      rate: 0.88,
      pitch: 0.91,
      volume: 0.85,
    });
  };

  const activeSummary = selectedChapter?.summaries[summaryLang];

  return (
    <div className="space-y-6">
      <ChapterSummarizerCard
        defaultLanguage={language}
        onChapterCreated={handleChaptersCreated}
      />

      <section className="grid gap-6 lg:grid-cols-12">
        {/* Left Chapter Selector */}
        <div className="manuscript-card rounded-2xl p-4 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#e4e2dc] pb-2.5">
            <h2 className="text-sm font-semibold text-[#1f2421]">
              {language === "hi" ? "अध्याय सूची" : "Chapters"} ({chapters.length})
            </h2>
            <BookOpen className="h-4 w-4 text-[#2f5249]" />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-8 text-xs text-[#5c635e]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading chapters...
            </div>
          ) : (
            <div className="space-y-2">
              {chapters.map((ch) => {
                const active = selectedChapter?.id === ch.id;
                const doneCount = ch.lessons.filter((l) => l.completed).length;
                return (
                  <div
                    key={ch.id}
                    onClick={() => setSelectedId(ch.id)}
                    className={`cursor-pointer rounded-xl border p-3 transition ${
                      active
                        ? "border-[#2f5249] bg-[#ecf2f0]/70"
                        : "border-[#e4e2dc] bg-[#f7f6f2]/60 hover:bg-[#f1efea]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#2f5249]">
                          {ch.sourceType === "photo" ? (
                            <ImageIcon className="h-3.5 w-3.5" />
                          ) : (
                            <FileText className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {ch.chapterNumber
                              ? `Ch. ${ch.chapterNumber}`
                              : ch.sourceType}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-sm font-semibold text-[#1f2421]">
                          {ch.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5c635e]">
                          {doneCount}/{ch.lessons.length}{" "}
                          {language === "hi" ? "पाठ पूर्ण" : "lessons done"}
                        </p>
                      </div>
                      {ch.sourceType !== "sample" && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteChapter(ch.id);
                          }}
                          className="rounded-lg p-1 text-[#5c635e] hover:bg-[#fbf3f3] hover:text-[#9b4a4a]"
                          title="Delete chapter"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Chapter Workspace */}
        <div className="manuscript-card rounded-2xl p-5 lg:col-span-8">
          {!selectedChapter ? (
            <p className="py-12 text-center text-sm text-[#5c635e]">
              Select or upload a chapter to study.
            </p>
          ) : (
            <div>
              <div className="border-b border-[#e4e2dc] pb-4">
                <p className="font-devanagari text-sm font-semibold text-[#2f5249]">
                  {selectedChapter.sanskritTitle}
                </p>
                <h2 className="font-serif-display text-2xl font-semibold text-[#1f2421]">
                  {selectedChapter.title}
                </h2>
                <p className="mt-1 text-xs text-[#5c635e]">
                  {selectedChapter.fileName} • {selectedChapter.aiEngineUsed}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    {
                      id: "summary",
                      labelEn: "Bilingual Summary",
                      labelHi: "द्विभाषी सारांश",
                    },
                    {
                      id: "shlokas",
                      labelEn: `Full Explanation & Examples (${selectedChapter.shlokas.length})`,
                      labelHi: `पूर्ण अध्याय व्याख्या व उदाहरण (${selectedChapter.shlokas.length})`,
                    },
                    {
                      id: "lessons",
                      labelEn: `Lessons (${selectedChapter.lessons.length})`,
                      labelHi: `नियमित पाठ (${selectedChapter.lessons.length})`,
                    },
                    {
                      id: "source",
                      labelEn: "Source",
                      labelHi: "मूल सामग्री",
                    },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setActiveTab(
                          tab.id as "summary" | "shlokas" | "lessons" | "source"
                        )
                      }
                      className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        activeTab === tab.id
                          ? "bg-[#2f5249] text-white"
                          : "border border-[#e4e2dc] bg-[#f7f6f2] text-[#5c635e] hover:bg-[#f1efea] hover:text-[#1f2421]"
                      }`}
                    >
                      {language === "hi" ? tab.labelHi : tab.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab === "summary" && (
                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center gap-1 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-1">
                      <Languages className="ml-2 mr-1 h-4 w-4 text-[#5c635e]" />
                      <button
                        type="button"
                        onClick={() => void handleSwitchSummaryLang("en")}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          summaryLang === "en"
                            ? "bg-[#2f5249] text-white"
                            : "text-[#5c635e]"
                        }`}
                      >
                        English Summary
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSwitchSummaryLang("hi")}
                        className={`font-devanagari rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          summaryLang === "hi"
                            ? "bg-[#2f5249] text-white"
                            : "text-[#5c635e]"
                        }`}
                      >
                        हिन्दी सारांश
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={summarizing}
                      onClick={() => void handleSwitchSummaryLang(summaryLang, true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
                    >
                      {summarizing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5 text-[#2f5249]" />
                      )}
                      {summaryLang === "hi" ? "पुनः सारांश" : "Regenerate"}
                    </button>
                  </div>

                  {activeSummary ? (
                    <div className="space-y-4">
                      <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#2f5249]">
                          {summaryLang === "hi" ? "सारांश" : "Overview"}
                        </p>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#1f2421]">
                          {activeSummary.overview}
                        </p>
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-2xl border border-[#e4e2dc] bg-white p-4">
                          <p className="text-xs font-semibold uppercase text-[#2f5249]">
                            {summaryLang === "hi" ? "मुख्य विषय" : "Key Themes"}
                          </p>
                          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-[#1f2421]">
                            {activeSummary.keyThemes.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="rounded-2xl border border-[#e4e2dc] bg-white p-4">
                          <p className="text-xs font-semibold uppercase text-[#2f5249]">
                            {summaryLang === "hi" ? "व्याकरण बिंदु" : "Grammar Highlights"}
                          </p>
                          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-[#1f2421]">
                            {activeSummary.grammarTakeaways.map((g, i) => (
                              <li key={i}>{g}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#e4e2dc] bg-white p-4">
                        <p className="text-xs font-semibold uppercase text-[#2f5249]">
                          {summaryLang === "hi" ? "शब्दार्थ" : "Key Vocabulary"}
                        </p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {activeSummary.vocabularyHighlights.map((v, i) => (
                            <div
                              key={i}
                              className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs"
                            >
                              <span className="font-devanagari font-semibold text-[#1f2421]">
                                {v.sanskrit}
                              </span>{" "}
                              <span className="text-[#5c635e]">— {v.meaning}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#2f5249]/25 bg-[#ecf2f0]/60 p-4">
                        <p className="text-xs font-semibold uppercase text-[#2f5249]">
                          {summaryLang === "hi" ? "मुख्य भाव" : "Core Takeaway"}
                        </p>
                        <p className="mt-1 text-sm font-medium text-[#1f2421]">
                          {activeSummary.moralOrMessage}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="py-8 text-sm text-[#5c635e]">
                      Generating summary...
                    </p>
                  )}
                </div>
              )}

              {activeTab === "shlokas" && (
                <div className="mt-5 space-y-6">
                  {/* 1. Complete Full-Chapter Narrative Explanation */}
                  <div className="rounded-2xl border border-[#2f5249]/25 bg-[#ecf2f0]/50 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e2dc] pb-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#2f5249]">
                          {language === "hi"
                            ? "सम्पूर्ण अध्याय की विस्तृत व्याख्या"
                            : "Complete Chapter Walkthrough"}
                        </p>
                        <h3 className="font-serif-display text-lg font-semibold text-[#1f2421]">
                          {selectedChapter.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={deepExplaining}
                          onClick={() => void handleDeepExplain()}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea] disabled:opacity-60"
                        >
                          {deepExplaining ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2f5249]" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5 text-[#2f5249]" />
                          )}
                          {language === "hi"
                            ? "पूर्ण अध्याय व उदाहरण बनाएँ"
                            : "Generate Full Chapter & Examples"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            speakSanskrit(
                              language === "hi"
                                ? selectedChapter.fullChapterGuide
                                    ?.completeExplanationHi ||
                                    selectedChapter.summaries.hi?.overview ||
                                    ""
                                : selectedChapter.fullChapterGuide
                                    ?.completeExplanationEn ||
                                    selectedChapter.summaries.en?.overview ||
                                    "",
                              language
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#2f5249] hover:bg-[#f1efea]"
                        >
                          <Volume2 className="h-4 w-4" />
                          {language === "hi"
                            ? "पूर्ण व्याख्या सुनें"
                            : "Listen Full Explanation"}
                        </button>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#1f2421]">
                      {language === "hi"
                        ? selectedChapter.fullChapterGuide
                            ?.completeExplanationHi ||
                          selectedChapter.summaries.hi?.overview
                        : selectedChapter.fullChapterGuide
                            ?.completeExplanationEn ||
                          selectedChapter.summaries.en?.overview}
                    </p>
                    {explainError && (
                      <p className="mt-3 rounded-xl border border-[#9b4a4a]/30 bg-[#fbf3f3] px-3 py-2 text-xs font-medium text-[#9b4a4a]">
                        {explainError}
                      </p>
                    )}
                  </div>

                  {/* 2. Worked Sanskrit & Real-Life Examples */}
                  {selectedChapter.fullChapterGuide &&
                    selectedChapter.fullChapterGuide.examples.length > 0 && (
                      <div className="space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#2f5249]">
                          {language === "hi"
                            ? "व्याकरण व दैनिक जीवन के उदाहरण (Examples)"
                            : "Worked Sanskrit & Real-Life Examples"}
                        </p>
                        <div className="grid gap-4 md:grid-cols-2">
                          {selectedChapter.fullChapterGuide.examples.map(
                            (ex, i) => (
                              <div
                                key={i}
                                className="rounded-2xl border border-[#e4e2dc] bg-white p-4 space-y-2"
                              >
                                <p className="text-xs font-semibold text-[#2f5249]">
                                  {language === "hi" ? ex.titleHi : ex.titleEn}
                                </p>
                                <p className="font-devanagari rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-sm font-semibold text-[#1f2421]">
                                  {ex.sanskritExample}
                                </p>
                                {ex.transliteration && (
                                  <p className="text-[11px] italic text-[#5c635e]">
                                    {ex.transliteration}
                                  </p>
                                )}
                                <p className="text-xs leading-relaxed text-[#1f2421]">
                                  {language === "hi"
                                    ? ex.explanationHi
                                    : ex.explanationEn}
                                </p>
                                {(ex.realLifeExampleEn ||
                                  ex.realLifeExampleHi) && (
                                  <div className="rounded-xl bg-[#ecf2f0]/60 px-3 py-2 text-xs text-[#1f2421]">
                                    <span className="font-semibold text-[#2f5249]">
                                      {language === "hi"
                                        ? "व्यावहारिक उदाहरण: "
                                        : "Real-Life Example: "}
                                    </span>
                                    {language === "hi"
                                      ? ex.realLifeExampleHi
                                      : ex.realLifeExampleEn}
                                  </div>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                  {/* 3. Section-by-Section / Paragraph & Shloka Breakdown */}
                  <div className="space-y-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#5c635e]">
                      {language === "hi"
                        ? "खण्ड-वार / श्लोक एवं गद्यांश विश्लेषण"
                        : "Section-by-Section Passage & Verse Breakdown"}
                    </p>
                    {selectedChapter.shlokas.map((s, idx) => (
                      <div
                        key={s.id}
                        className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2]/70 p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <span className="rounded-full border border-[#e4e2dc] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#2f5249]">
                              {language === "hi"
                                ? `खण्ड / श्लोक ${idx + 1}`
                                : `Section / Verse ${idx + 1}`}
                            </span>
                            <p className="font-devanagari mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed text-[#1f2421]">
                              {s.sanskritDevanagari}
                            </p>
                            <p className="mt-1 whitespace-pre-line text-xs italic text-[#2f5249]">
                              {s.transliteration}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => speakSanskrit(s.sanskritDevanagari)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#2f5249] hover:bg-[#ecf2f0]"
                          >
                            <Volume2 className="h-4 w-4" />
                            {language === "hi" ? "सुनें" : "Recite"}
                          </button>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-[#e4e2dc] bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase text-[#5c635e]">
                              Pada-chheda (पदच्छेद)
                            </p>
                            <p className="font-devanagari mt-1 text-xs leading-relaxed text-[#1f2421]">
                              {s.padachheda}
                            </p>
                          </div>
                          <div className="rounded-xl border border-[#e4e2dc] bg-white p-3">
                            <p className="text-[11px] font-semibold uppercase text-[#5c635e]">
                              Anvaya / Flow (अन्वयः)
                            </p>
                            <p className="font-devanagari mt-1 text-xs leading-relaxed text-[#1f2421]">
                              {s.anvaya}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3 rounded-xl border border-[#e4e2dc] bg-white p-3.5">
                          <p className="text-[11px] font-semibold uppercase text-[#2f5249]">
                            {language === "hi" ? "विस्तृत व्याख्या" : "Detailed Explanation"}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-[#1f2421]">
                            {language === "hi" ? s.explanationHi : s.explanationEn}
                          </p>
                          <p className="mt-2 text-xs text-[#5c635e]">
                            <span className="font-semibold">
                              {language === "hi" ? "व्याकरण:" : "Grammar:"}
                            </span>{" "}
                            {language === "hi" ? s.grammarNotesHi : s.grammarNotesEn}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "lessons" && (
                <div className="mt-5">
                  <LessonPlayer
                    chapter={selectedChapter}
                    language={language}
                    onToggleLesson={handleToggleLesson}
                  />
                </div>
              )}

              {activeTab === "source" && (
                <div className="mt-5 space-y-4">
                  {selectedChapter.fileUrl &&
                    selectedChapter.sourceType === "photo" && (
                      <div className="overflow-hidden rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={selectedChapter.fileUrl}
                          alt={selectedChapter.title}
                          className="max-h-96 w-full object-contain"
                        />
                      </div>
                    )}
                  {selectedChapter.fileUrl &&
                    selectedChapter.sourceType === "pdf" && (
                      <a
                        href={selectedChapter.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-4 py-2 text-xs font-semibold text-[#2f5249] hover:bg-[#ecf2f0]"
                      >
                        <FileText className="h-4 w-4" />
                        Open Original PDF ({selectedChapter.fileName})
                      </a>
                    )}
                  <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
                    <p className="text-xs font-semibold uppercase text-[#5c635e]">
                      Extracted Text
                    </p>
                    <pre className="font-devanagari mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#1f2421]">
                      {selectedChapter.extractedText}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
