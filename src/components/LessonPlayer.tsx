"use client";

import React, { useState } from "react";
import { CheckCircle2, Circle, Play, Volume2 } from "lucide-react";
import { speakCalmly, unlockCalmAudio } from "@/lib/calmVoice";
import { Chapter, TeachingLanguage } from "@/domain/types";

interface LessonPlayerProps {
  chapter: Chapter;
  language: TeachingLanguage;
  onToggleLesson: (lessonId: string, completed: boolean) => Promise<void>;
}

export function LessonPlayer({
  chapter,
  language,
  onToggleLesson,
}: LessonPlayerProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const lessons = chapter.lessons;
  const current = lessons[activeIndex] ?? lessons[0];

  const speakText = (text: string, langCode: string) => {
    unlockCalmAudio();
    speakCalmly(text, { langCode, rate: 0.88, pitch: 0.91, volume: 0.85 });
  };

  if (!current) {
    return (
      <p className="py-6 text-sm text-[#5c635e]">
        {language === "hi"
          ? "इस अध्याय में अभी कोई पाठ नहीं है।"
          : "No lessons generated for this chapter yet."}
      </p>
    );
  }

  const handleToggle = async (lessonId: string, nextVal: boolean) => {
    setUpdatingId(lessonId);
    try {
      await onToggleLesson(lessonId, nextVal);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Lesson Sequence Sidebar */}
      <div className="space-y-2 lg:col-span-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5c635e]">
          {language === "hi" ? "नियमित पाठ क्रम" : "Chapter Lesson Sequence"}
        </p>
        {lessons.map((lesson, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${
                active
                  ? "border-[#2f5249] bg-[#ecf2f0]/70"
                  : "border-[#e4e2dc] bg-[#f7f6f2]/60 hover:bg-[#f1efea]"
              }`}
            >
              {lesson.completed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2e6b4e]" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#5c635e]" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#1f2421]">
                  {language === "hi" ? lesson.titleHi : lesson.titleEn}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#5c635e]">
                  {language === "hi" ? lesson.objectiveHi : lesson.objectiveEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Lesson Content */}
      <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2]/70 p-5 lg:col-span-8">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e4e2dc] pb-4">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#2f5249] border border-[#e4e2dc]">
              <Play className="h-3 w-3" />
              {language === "hi" ? `पाठ ${current.order}` : `Lesson ${current.order}`}
            </span>
            <h3 className="font-serif-display mt-1.5 text-xl font-semibold text-[#1f2421]">
              {language === "hi" ? current.titleHi : current.titleEn}
            </h3>
            <p className="mt-1 text-xs font-medium text-[#5c635e]">
              {language === "hi" ? current.objectiveHi : current.objectiveEn}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                speakText(
                  language === "hi" ? current.contentHi : current.contentEn,
                  language === "hi" ? "hi-IN" : "en-IN"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-2 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
            >
              <Volume2 className="h-4 w-4 text-[#2f5249]" />
              {language === "hi" ? "सुनें" : "Listen"}
            </button>

            <button
              type="button"
              disabled={updatingId === current.id}
              onClick={() => void handleToggle(current.id, !current.completed)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                current.completed
                  ? "bg-[#2e6b4e] text-white"
                  : "calm-primary-btn"
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {current.completed
                ? language === "hi"
                  ? "पूर्ण चिह्नित"
                  : "Completed"
                : language === "hi"
                ? "पाठ पूर्ण चिह्नित करें"
                : "Mark Lesson Attended"}
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-[#e4e2dc] bg-white p-4">
            <p className="whitespace-pre-line text-sm leading-relaxed text-[#1f2421]">
              {language === "hi" ? current.contentHi : current.contentEn}
            </p>
          </div>

          {(language === "hi" ? current.keyPointsHi : current.keyPointsEn).length >
            0 && (
            <div className="rounded-xl border border-[#e4e2dc] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#2f5249]">
                {language === "hi" ? "मुख्य शिक्षण बिंदु" : "Key Study Points"}
              </p>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#1f2421]">
                {(language === "hi"
                  ? current.keyPointsHi
                  : current.keyPointsEn
                ).map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {current.pronunciationDrills.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#2f5249]">
                {language === "hi"
                  ? "सस्वर उच्चारण अभ्यास"
                  : "Pronunciation Drills"}
              </p>
              {current.pronunciationDrills.map((drill, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#e4e2dc] bg-white p-3.5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-devanagari text-base font-semibold text-[#1f2421]">
                      {drill.sanskrit}
                    </p>
                    <p className="text-xs italic text-[#2f5249]">
                      {drill.transliteration}
                    </p>
                    <p className="mt-1 text-xs text-[#5c635e]">
                      {language === "hi" ? drill.tipHi : drill.tipEn}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(drill.sanskrit, "hi-IN")}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs font-semibold text-[#2f5249] hover:bg-[#ecf2f0]"
                  >
                    <Volume2 className="h-4 w-4" />
                    {language === "hi" ? "उच्चारण सुनें" : "Hear Sanskrit"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
