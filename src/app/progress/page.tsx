"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  TrendingUp,
} from "lucide-react";
import { ProgressAnalytics } from "@/domain/types";
import { useGuru } from "@/context/GuruContext";

export default function ProgressPage() {
  const { language } = useGuru();
  const [analytics, setAnalytics] = useState<ProgressAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/progress", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as { analytics: ProgressAnalytics };
          setAnalytics(data.analytics);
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

  if (loading || !analytics) {
    return (
      <div className="manuscript-card rounded-2xl p-8 text-center text-sm text-[#5c635e]">
        Loading Sanskrit progress analytics...
      </div>
    );
  }

  const report =
    language === "hi"
      ? analytics.diagnosticReportHi
      : analytics.diagnosticReportEn;

  return (
    <div className="space-y-6">
      <section className="manuscript-card rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f5249]">
          <BarChart3 className="h-4 w-4" />
          {language === "hi"
            ? "प्रगति एवं रिपोर्ट विश्लेषण"
            : "Performance Analytics & Diagnostic Report"}
        </div>
        <h1 className="font-serif-display mt-1 text-2xl font-semibold text-[#1f2421]">
          {language === "hi"
            ? "आपकी संस्कृत प्रगति रिपोर्ट"
            : "Your Sanskrit Mastery & Study Report"}
        </h1>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <p className="text-xs font-medium text-[#5c635e]">
              {language === "hi" ? "पाठ पूर्णता" : "Lessons Completed"}
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#1f2421]">
              {analytics.completedLessons} / {analytics.totalLessons}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <p className="text-xs font-medium text-[#5c635e]">
              {language === "hi" ? "औसत परीक्षा स्कोर" : "Avg Test Score"}
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#2e6b4e]">
              {analytics.averageTestScore}%
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <p className="text-xs font-medium text-[#5c635e]">
              {language === "hi" ? "औसत गृहकार्य स्कोर" : "Avg Homework Score"}
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#3e5663]">
              {analytics.averageHomeworkScore}%
            </p>
          </div>
          <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
            <p className="text-xs font-medium text-[#5c635e]">
              {language === "hi" ? "उपस्थित कक्षाएँ" : "Classes Attended"}
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#2f5249]">
              {analytics.classesAttended}
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="manuscript-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-[#e4e2dc] pb-3">
            <TrendingUp className="h-4 w-4 text-[#2f5249]" />
            <h2 className="text-sm font-semibold text-[#1f2421]">
              {language === "hi"
                ? "परीक्षा व गृहकार्य अंक प्रवृत्ति"
                : "Test & Homework Score History"}
            </h2>
          </div>

          {analytics.scoreTrend.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#5c635e]">
              Complete a test or submit homework to view your score trend.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {analytics.scoreTrend.map((pt, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#1f2421]">
                      {pt.label}{" "}
                      <span className="text-[#5c635e]">({pt.date})</span>
                    </span>
                    <span className="font-semibold text-[#2f5249]">
                      {pt.score}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#e4e2dc]">
                    <div
                      className={`h-full rounded-full ${
                        pt.kind === "test" ? "bg-[#2f5249]" : "bg-[#3e5663]"
                      }`}
                      style={{ width: `${pt.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="manuscript-card rounded-2xl p-5 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-[#e4e2dc] pb-3">
            <Award className="h-4 w-4 text-[#2e6b4e]" />
            <h2 className="text-sm font-semibold text-[#1f2421]">
              {language === "hi"
                ? "कौशल-वार दक्षता"
                : "Skill-by-Skill Accuracy"}
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            {analytics.skillBreakdown.map((sk) => (
              <div key={sk.skill} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1f2421]">{sk.skill}</span>
                  <span className="text-[#5c635e]">
                    {sk.attempts > 0
                      ? `${sk.accuracy}% (${sk.attempts} Qs)`
                      : "No attempts yet"}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#e4e2dc]">
                  <div
                    className="h-full rounded-full bg-[#2f5249]"
                    style={{ width: `${sk.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="manuscript-card rounded-2xl p-5">
        <div className="flex items-center gap-2 border-b border-[#e4e2dc] pb-3">
          <BookOpen className="h-4 w-4 text-[#2f5249]" />
          <h2 className="text-sm font-semibold text-[#1f2421]">
            {language === "hi" ? "अध्याय प्रगति" : "Chapter Mastery"}
          </h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {analytics.chapterMastery.map((cm) => (
            <div
              key={cm.chapterId}
              className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-[#1f2421]">{cm.title}</span>
                <span className="text-[#2f5249]">{cm.progressPct}% lessons</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#e4e2dc]">
                <div
                  className="h-full rounded-full bg-[#2f5249]"
                  style={{ width: `${cm.progressPct}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-[#5c635e]">
                {cm.averageScore !== null
                  ? `Average Test Score: ${cm.averageScore}%`
                  : "No chapter tests taken yet"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="manuscript-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#2e6b4e]">
            <CheckCircle2 className="h-4 w-4" />
            {language === "hi" ? "मज़बूत पक्ष" : "Strengths"}
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#1f2421]">
            {report.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>

        <div className="manuscript-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#6d5b4b]">
            <AlertCircle className="h-4 w-4" />
            {language === "hi" ? "सुधार के क्षेत्र" : "Focus Areas"}
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#1f2421]">
            {report.weakAreas.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>

        <div className="manuscript-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#2f5249]">
            <Compass className="h-4 w-4" />
            {language === "hi" ? "आचार्य की सलाह" : "Study Recommendations"}
          </div>
          <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#1f2421]">
            {report.recommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
