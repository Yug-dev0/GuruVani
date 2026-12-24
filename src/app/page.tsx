"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  BookOpen,
  Camera,
  CheckCircle2,
  CheckSquare,
  FileCheck2,
  Mic,
  ShieldCheck,
} from "lucide-react";
import {
  Chapter,
  HomeworkAssignment,
  ProgressAnalytics,
  TestAttempt,
} from "@/domain/types";
import { useGuru } from "@/context/GuruContext";
import { LandingPage } from "@/components/LandingPage";
import { GitaLessonsSection } from "@/components/GitaLessonsSection";

export default function HomePage() {
  const { user, loadingUser, language, notifications, markNotificationRead } =
    useGuru();
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [tests, setTests] = useState<TestAttempt[]>([]);
  const [homework, setHomework] = useState<HomeworkAssignment[]>([]);
  const [analytics, setAnalytics] = useState<ProgressAnalytics | null>(null);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      try {
        const [chRes, tRes, hwRes, pRes] = await Promise.all([
          fetch("/api/chapters", { cache: "no-store" }),
          fetch("/api/tests", { cache: "no-store" }),
          fetch("/api/homework", { cache: "no-store" }),
          fetch("/api/progress", { cache: "no-store" }),
        ]);
        if (!active) return;
        if (chRes.ok) {
          const d = (await chRes.json()) as { chapters: Chapter[] };
          setChapters(d.chapters || []);
        }
        if (tRes.ok) {
          const d = (await tRes.json()) as { tests: TestAttempt[] };
          setTests(d.tests || []);
        }
        if (hwRes.ok) {
          const d = (await hwRes.json()) as { homework: HomeworkAssignment[] };
          setHomework(d.homework || []);
        }
        if (pRes.ok) {
          const d = (await pRes.json()) as { analytics: ProgressAnalytics };
          setAnalytics(d.analytics || null);
        }
      } finally {
        if (active) setLoadingData(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [user]);

  if (loadingUser) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-sm text-[#5c635e]">
        Loading GuruVani...
      </div>
    );
  }

  // First-time / logged-out visitors always see the calm Landing Page first
  if (!user) {
    return <LandingPage isAuthenticated={false} />;
  }

  const latestLessonNotif =
    notifications.find((n) => !n.read && n.type === "lesson_reminder") ||
    notifications.find((n) => !n.read);

  const pendingTests = tests.filter((t) => t.status === "pending");
  const pendingHw = homework.filter((h) => h.status === "assigned");
  const activeChapter = chapters[0];

  const studyChecklist = [
    {
      labelEn: "Upload school textbook PDF or chapter photo (split chapter-wise)",
      labelHi: "स्कूल पुस्तक PDF या अध्याय फोटो अपलोड करें (अध्याय-वार)",
      href: "/chapters",
      done: chapters.length > 0,
    },
    {
      labelEn: "Listen to Bhagavad Gita verses & Hindi explanations",
      labelHi: "भगवद्गीता के श्लोक और हिन्दी व्याख्या सुनें",
      href: "/gita",
      done: true,
    },
    {
      labelEn: "Complete a chapter lesson & bilingual summary (English / Hindi)",
      labelHi: "अध्याय पाठ और द्विभाषी सारांश पूरा करें",
      href: "/chapters",
      done: (analytics?.completedLessons ?? 0) > 0,
    },
    {
      labelEn: "Take a written exam & upload paper photo for AI grading",
      labelHi: "लिखित परीक्षा दें और उत्तर-पुस्तिका फोटो से अंक पाएँ",
      href: "/tests",
      done: tests.some(
        (t) => t.mode === "written_paper" && t.status === "completed"
      ),
    },
    {
      labelEn: "Take a Duolingo-style oral voice challenge (input + output audio)",
      labelHi: "मौखिक आवाज़ परीक्षा दें (बोलकर और सुनकर)",
      href: "/tests",
      done: tests.some(
        (t) => t.mode === "oral_duolingo" && t.status === "completed"
      ),
    },
    {
      labelEn: "Snap handwritten homework with live camera for cross-check",
      labelHi: "लाइव कैमरे से गृहकार्य फोटो भेजकर जाँच कराएँ",
      href: "/homework",
      done: homework.some((h) => h.status === "checked"),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Calm Study Welcome Header */}
      <section className="manuscript-card rounded-2xl p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ecf2f0] px-3 py-1 text-xs font-medium text-[#2f5249]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {user.name} • {user.level}
            </div>
            <h1 className="font-serif-display mt-2 text-2xl font-semibold text-[#1f2421] sm:text-3xl">
              {language === "hi"
                ? "शांत और व्यवस्थित संस्कृत अध्ययन"
                : "Welcome to Your Calm Sanskrit Study Desk"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#5c635e]">
              {latestLessonNotif
                ? language === "hi"
                  ? latestLessonNotif.messageHi
                  : latestLessonNotif.messageEn
                : language === "hi"
                ? "अपनी पुस्तक PDF अपलोड करें, भगवद्गीता के पाठ सुनें, लिखित व मौखिक परीक्षा दें।"
                : "Study your school textbook chapter-by-chapter, listen to Bhagavad Gita lessons with Hindi explanations, and practice written & oral tests."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {latestLessonNotif && (
              <Link
                href={latestLessonNotif.actionHref}
                onClick={() => void markNotificationRead(latestLessonNotif.id)}
                className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold"
              >
                <BellRing className="h-4 w-4" />
                {language === "hi" ? "पाठ शुरू करें" : "Start Lesson"}
              </Link>
            )}
            <Link
              href="/welcome"
              className="inline-flex items-center gap-2 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-4 py-2.5 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
            >
              View Landing Sanctuary
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="manuscript-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5c635e]">
            <span>{language === "hi" ? "कुल अध्याय" : "Textbook Chapters"}</span>
            <BookOpen className="h-4 w-4 text-[#2f5249]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#1f2421]">
            {loadingData ? "—" : analytics?.totalChapters ?? chapters.length}
          </p>
          <p className="mt-0.5 text-xs text-[#5c635e]">
            {analytics
              ? `${analytics.completedLessons}/${analytics.totalLessons} lessons done`
              : ""}
          </p>
        </div>

        <div className="manuscript-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5c635e]">
            <span>{language === "hi" ? "औसत परीक्षा अंक" : "Average Test Score"}</span>
            <FileCheck2 className="h-4 w-4 text-[#2e6b4e]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#1f2421]">
            {loadingData ? "—" : `${analytics?.averageTestScore ?? 0}%`}
          </p>
          <p className="mt-0.5 text-xs text-[#5c635e]">
            {analytics?.testsCompleted ?? 0} completed
          </p>
        </div>

        <div className="manuscript-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5c635e]">
            <span>{language === "hi" ? "गृहकार्य जाँच" : "Homework Checked"}</span>
            <Camera className="h-4 w-4 text-[#3e5663]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#1f2421]">
            {loadingData ? "—" : `${analytics?.averageHomeworkScore ?? 0}%`}
          </p>
          <p className="mt-0.5 text-xs text-[#5c635e]">
            {pendingHw.length} pending upload
          </p>
        </div>

        <div className="manuscript-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5c635e]">
            <span>{language === "hi" ? "उपस्थित कक्षाएँ" : "Classes Attended"}</span>
            <CheckSquare className="h-4 w-4 text-[#2f5249]" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-[#1f2421]">
            {loadingData ? "—" : `${analytics?.classesAttended ?? 0}`}
          </p>
          <p className="mt-0.5 text-xs text-[#5c635e]">
            {analytics?.studyStreakDays ?? 0} active study days
          </p>
        </div>
      </section>

      {/* DEDICATED BHAGAVAD GITA AUDIO & HINDI EXPLANATION SECTION ON DASHBOARD */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2f5249]">
            {language === "hi"
              ? "विशेष खण्ड • श्रीमद्भगवद्गीता सस्वर पाठ"
              : "Dedicated Section • Bhagavad Gita Audio & Hindi Lessons"}
          </p>
          <Link
            href="/gita"
            className="text-xs font-semibold text-[#2f5249] hover:underline"
          >
            {language === "hi"
              ? "सभी गीता अध्याय खोलें →"
              : "Open Full Gita Library →"}
          </Link>
        </div>
        <GitaLessonsSection compact />
      </div>

      {/* Interactive Student Workflow Checklist + Active Chapter */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="manuscript-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#e4e2dc] pb-3">
            <h2 className="font-serif-display text-lg font-semibold text-[#1f2421]">
              {language === "hi"
                ? "दैनिक अध्ययन चेकलिस्ट"
                : "Student Study Checklist"}
            </h2>
            <span className="text-xs font-medium text-[#5c635e]">
              {studyChecklist.filter((s) => s.done).length} /{" "}
              {studyChecklist.length}
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {studyChecklist.map((item, idx) => (
              <Link
                key={idx}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2]/60 px-3.5 py-2.5 text-xs transition hover:bg-[#f1efea]"
              >
                <div className="flex items-center gap-2.5">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      item.done ? "text-[#2e6b4e]" : "text-[#b6bcb7]"
                    }`}
                  />
                  <span className="font-medium text-[#1f2421]">
                    {language === "hi" ? item.labelHi : item.labelEn}
                  </span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#5c635e]" />
              </Link>
            ))}
          </div>
        </div>

        <div className="manuscript-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#e4e2dc] pb-3">
            <h2 className="font-serif-display text-lg font-semibold text-[#1f2421]">
              {language === "hi"
                ? "वर्तमान अध्याय व कार्य"
                : "Active Chapter & Queue"}
            </h2>
            <Link
              href="/chapters"
              className="text-xs font-semibold text-[#2f5249] hover:underline"
            >
              Open Chapters →
            </Link>
          </div>
          {activeChapter ? (
            <div className="mt-4 space-y-3">
              <div>
                <p className="font-devanagari text-xs font-semibold text-[#2f5249]">
                  {activeChapter.sanskritTitle}
                </p>
                <p className="text-base font-semibold text-[#1f2421]">
                  {activeChapter.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5c635e]">
                  {activeChapter.summaries[language]?.overview ||
                    activeChapter.summaries.en?.overview}
                </p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Link
                  href="/tutor"
                  className="flex items-center gap-2.5 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-3 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
                >
                  <Mic className="h-4 w-4 text-[#2f5249]" />
                  Talk with Verbal Acharya
                </Link>
                <Link
                  href="/homework"
                  className="flex items-center gap-2.5 rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-3 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
                >
                  <Camera className="h-4 w-4 text-[#2f5249]" />
                  {pendingHw.length} Homework Waiting
                </Link>
              </div>
              {pendingTests.length > 0 && (
                <Link
                  href="/tests"
                  className="block rounded-xl border border-[#2f5249]/25 bg-[#ecf2f0]/60 p-3 text-xs font-medium text-[#2f5249]"
                >
                  Pending assessment: {pendingTests[0].title} →
                </Link>
              )}
            </div>
          ) : (
            <p className="py-8 text-sm text-[#5c635e]">
              Upload your school book PDF to begin studying chapter-by-chapter.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
