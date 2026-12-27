"use client";

import React, { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
} from "lucide-react";
import { Chapter, HomeworkAssignment } from "@/domain/types";
import { useGuru } from "@/context/GuruContext";
import { CameraCapture } from "@/components/CameraCapture";
import {
  prepareImageForUpload,
  safeReadJsonResponse,
} from "@/lib/clientUploadPrep";

export default function HomeworkPage() {
  const { language } = useGuru();
  const [homeworkList, setHomeworkList] = useState<HomeworkAssignment[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState("");
  const [activeId, setActiveId] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [hwRes, chRes] = await Promise.all([
        fetch("/api/homework", { cache: "no-store" }),
        fetch("/api/chapters", { cache: "no-store" }),
      ]);
      if (!active) return;
      if (hwRes.ok) {
        const d = (await hwRes.json()) as { homework: HomeworkAssignment[] };
        const list = d.homework || [];
        setHomeworkList(list);
        if (list.length) {
          const pending = list.find((h) => h.status === "assigned") ?? list[0];
          setActiveId(pending.id);
        }
      }
      if (chRes.ok) {
        const d = (await chRes.json()) as { chapters: Chapter[] };
        setChapters(d.chapters || []);
        if (d.chapters?.length) {
          setSelectedChapterId(d.chapters[0].id);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const activeHw =
    homeworkList.find((h) => h.id === activeId) ?? homeworkList[0];

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/homework/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId: selectedChapterId || undefined }),
      });
      const parsed = await safeReadJsonResponse<{ homework?: HomeworkAssignment }>(
        res
      );
      if (parsed.ok && parsed.data?.homework) {
        const createdHw = parsed.data.homework;
        setHomeworkList((prev) => [createdHw, ...prev]);
        setActiveId(createdHw.id);
        setPhotoFile(null);
        setNotes("");
      } else {
        setError(parsed.errorMessage || "Could not assign new homework.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHw) return;
    setError(null);
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("homeworkId", activeHw.id);
      fd.append("language", language);
      if (notes.trim()) fd.append("notes", notes.trim());
      if (photoFile) {
        const prepared = await prepareImageForUpload(photoFile, 1800, 650 * 1024);
        fd.append("photo", prepared);
      }

      const res = await fetch("/api/homework/submit", {
        method: "POST",
        body: fd,
      });
      const parsed = await safeReadJsonResponse<{
        homework?: HomeworkAssignment;
        error?: string;
      }>(res);
      if (!parsed.ok || !parsed.data?.homework) {
        setError(parsed.errorMessage || "Homework check failed.");
        return;
      }

      const updatedHw = parsed.data.homework;
      setHomeworkList((prev) =>
        prev.map((h) => (h.id === updatedHw.id ? updatedHw : h))
      );
      setPhotoFile(null);
      setNotes("");
    } catch {
      setError("Network error while checking homework.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="manuscript-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif-display text-2xl font-semibold text-[#1f2421]">
              {language === "hi"
                ? "नियमित गृहकार्य एवं कैमरा जाँच"
                : "Regular Homework & Camera Cross-Check"}
            </h1>
            <p className="mt-1 text-xs text-[#5c635e]">
              {language === "hi"
                ? "कॉपी में लिखकर लाइव कैमरे से फोटो खींचें और AI से एक-एक उत्तर की जाँच कराएँ।"
                : "Complete exercises in your notebook, snap a photo, and get line-by-line AI feedback."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs font-medium text-[#1f2421]"
            >
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate()}
              className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {language === "hi" ? "नया गृहकार्य लें" : "Assign Homework"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="manuscript-card rounded-2xl p-4 lg:col-span-4">
          <h2 className="mb-3 border-b border-[#e4e2dc] pb-2 text-sm font-semibold text-[#1f2421]">
            {language === "hi" ? "गृहकार्य सूची" : "Assigned Homework"}
          </h2>
          <div className="space-y-2">
            {homeworkList.map((hw) => {
              const active = activeHw?.id === hw.id;
              return (
                <button
                  key={hw.id}
                  type="button"
                  onClick={() => {
                    setActiveId(hw.id);
                    setError(null);
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-[#2f5249] bg-[#ecf2f0]/70"
                      : "border-[#e4e2dc] bg-[#f7f6f2]/70 hover:bg-[#f1efea]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1f2421]">
                      {hw.title}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        hw.status === "checked"
                          ? "bg-[#edf4f0] text-[#2e6b4e]"
                          : "border border-[#e4e2dc] bg-white text-[#5c635e]"
                      }`}
                    >
                      {hw.crossCheck
                        ? `${hw.crossCheck.overallScore}%`
                        : language === "hi"
                        ? "देय"
                        : "Due"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#5c635e]">
                    {language === "hi" ? "अंतिम तिथि:" : "Due:"} {hw.dueDate}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="manuscript-card rounded-2xl p-5 lg:col-span-8">
          {!activeHw ? (
            <p className="py-10 text-center text-sm text-[#5c635e]">
              Assign homework to begin.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="border-b border-[#e4e2dc] pb-4">
                <p className="text-xs font-semibold uppercase text-[#2f5249]">
                  {activeHw.chapterTitle} • Due {activeHw.dueDate}
                </p>
                <h2 className="font-serif-display mt-1 text-xl font-semibold text-[#1f2421]">
                  {activeHw.title}
                </h2>

                <div className="mt-3 rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-4">
                  <p className="text-xs font-semibold uppercase text-[#5c635e]">
                    {language === "hi" ? "करने योग्य कार्य" : "Tasks to Complete"}
                  </p>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-[#1f2421]">
                    {(language === "hi"
                      ? activeHw.tasksHi
                      : activeHw.tasksEn
                    ).map((task, i) => (
                      <li key={i} className="font-devanagari">
                        {task}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <CameraCapture
                  language={language}
                  onFileSelected={(file) => setPhotoFile(file)}
                />

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-[#5c635e]">
                    {language === "hi"
                      ? "वैकल्पिक लिखित उत्तर / टिप्पणी"
                      : "Optional Written Notes"}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      language === "hi"
                        ? "चाहें तो अपना उत्तर या सन्धि-विच्छेद यहाँ भी लिखें..."
                        : "Optionally type extra answers alongside your notebook photo..."
                    }
                    className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm text-[#1f2421] outline-none focus:border-[#2f5249] focus:bg-white"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-[#9b4a4a]/30 bg-[#fbf3f3] px-3.5 py-2.5 text-xs font-medium text-[#9b4a4a]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="calm-primary-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Cross-Checking Your Homework...
                    </>
                  ) : (
                    <>
                      <ClipboardCheck className="h-4 w-4" />
                      {language === "hi"
                        ? "गृहकार्य भेजें व जाँच कराएँ"
                        : "Submit Photo & Cross-Check Work"}
                    </>
                  )}
                </button>
              </form>

              {activeHw.crossCheck && (
                <div className="space-y-4 rounded-2xl border border-[#2f5249]/25 bg-[#ecf2f0]/50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-[#2e6b4e]" />
                      <h3 className="text-base font-semibold text-[#1f2421]">
                        {language === "hi"
                          ? "आचार्य गृहकार्य जाँच रिपोर्ट"
                          : "Cross-Check Feedback"}
                      </h3>
                    </div>
                    <span className="rounded-full bg-[#2f5249] px-3 py-1 text-xs font-semibold text-white">
                      {activeHw.crossCheck.overallScore}% •{" "}
                      {activeHw.crossCheck.status === "approved"
                        ? language === "hi"
                          ? "स्वीकृत"
                          : "Approved"
                        : language === "hi"
                        ? "सुधार अपेक्षित"
                        : "Needs Revision"}
                    </span>
                  </div>

                  {activeHw.submissionPhotoUrl && (
                    <div className="overflow-hidden rounded-xl border border-[#e4e2dc] bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeHw.submissionPhotoUrl}
                        alt="Submitted homework"
                        className="max-h-56 w-full object-contain"
                      />
                    </div>
                  )}

                  <p className="text-sm leading-relaxed text-[#1f2421]">
                    {language === "hi"
                      ? activeHw.crossCheck.summaryHi
                      : activeHw.crossCheck.summaryEn}
                  </p>

                  <div className="space-y-2.5">
                    {activeHw.crossCheck.itemChecks.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#e4e2dc] bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#1f2421]">
                            {item.questionPrompt}
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                              item.verdict === "correct"
                                ? "bg-[#edf4f0] text-[#2e6b4e]"
                                : item.verdict === "partial"
                                ? "bg-[#f7f4ee] text-[#6d5b4b]"
                                : "bg-[#fbf3f3] text-[#9b4a4a]"
                            }`}
                          >
                            {item.verdict}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5c635e]">
                          <Camera className="mr-1 inline h-3 w-3" />
                          <span className="font-medium">Detected:</span>{" "}
                          {item.studentWorkDetected}
                        </p>
                        <p className="mt-1 text-xs text-[#1f2421]">
                          {language === "hi"
                            ? item.correctionHi
                            : item.correctionEn}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
