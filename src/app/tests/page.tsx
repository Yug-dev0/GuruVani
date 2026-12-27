"use client";

import React, { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  FileCheck2,
  FileText,
  Loader2,
  Mic,
  Plus,
  Square,
  Turtle,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { speakCalmly, unlockCalmAudio } from "@/lib/calmVoice";
import {
  formatMicDuration,
  useCalmMicRecorder,
} from "@/lib/useCalmMicRecorder";
import { Chapter, QuestionEvaluation, TestAttempt, TestMode } from "@/domain/types";
import { useGuru } from "@/context/GuruContext";
import { CameraCapture } from "@/components/CameraCapture";
import {
  prepareImageForUpload,
  safeReadJsonResponse,
} from "@/lib/clientUploadPrep";

export default function TestsPage() {
  const { language } = useGuru();
  const [tests, setTests] = useState<TestAttempt[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [selectedChapterId, setSelectedChapterId] = useState("");
  const [generateMode, setGenerateMode] = useState<TestMode>("written_paper");
  const [activeTestId, setActiveTestId] = useState<string>("");

  // MCQ state
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Written paper photo upload state
  const [paperPhoto, setPaperPhoto] = useState<File | null>(null);
  const [paperNotes, setPaperNotes] = useState("");

  // Duolingo oral test state
  const [oralIdx, setOralIdx] = useState(0);
  const [oralTranscript, setOralTranscript] = useState("");
  const [oralMicLang, setOralMicLang] = useState<"hi-IN" | "en-IN">("hi-IN");
  const [oralFeedback, setOralFeedback] = useState<QuestionEvaluation | null>(null);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [tRes, cRes] = await Promise.all([
        fetch("/api/tests", { cache: "no-store" }),
        fetch("/api/chapters", { cache: "no-store" }),
      ]);
      if (!active) return;
      if (tRes.ok) {
        const d = (await tRes.json()) as { tests: TestAttempt[] };
        setTests(d.tests || []);
        if (d.tests?.length) setActiveTestId(d.tests[0].id);
      }
      if (cRes.ok) {
        const d = (await cRes.json()) as { chapters: Chapter[] };
        setChapters(d.chapters || []);
        if (d.chapters?.length) setSelectedChapterId(d.chapters[0].id);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const activeTest = tests.find((t) => t.id === activeTestId) ?? tests[0];
  const effectiveMode: TestMode = activeTest?.mode ?? "mcq";

  const handleGenerateTest = async (modeToCreate: TestMode = generateMode) => {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch("/api/tests/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chapterId: selectedChapterId || undefined,
          language,
          mode: modeToCreate,
          questionCount: 4,
        }),
      });
      const parsed = await safeReadJsonResponse<{ test?: TestAttempt }>(res);
      if (parsed.ok && parsed.data?.test) {
        const createdTest = parsed.data.test;
        setTests((prev) => [createdTest, ...prev]);
        setActiveTestId(createdTest.id);
        setAnswers({});
        setPaperPhoto(null);
        setPaperNotes("");
        setOralIdx(0);
        setOralTranscript("");
        setOralFeedback(null);
      } else {
        setError(parsed.errorMessage || "Could not create test.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitMcq = async () => {
    if (!activeTest) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/tests/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId: activeTest.id, answers }),
      });
      if (res.ok) {
        const data = (await res.json()) as { test: TestAttempt };
        setTests((prev) =>
          prev.map((t) => (t.id === data.test.id ? data.test : t))
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitWrittenPaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTest) return;
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("testId", activeTest.id);
      fd.append("language", language);
      if (paperNotes.trim()) fd.append("notes", paperNotes.trim());
      if (paperPhoto) {
        const prepared = await prepareImageForUpload(paperPhoto, 1800, 650 * 1024);
        fd.append("photo", prepared);
      }

      const res = await fetch("/api/tests/submit-paper", {
        method: "POST",
        body: fd,
      });
      const parsed = await safeReadJsonResponse<{
        test?: TestAttempt;
        error?: string;
      }>(res);
      if (!parsed.ok || !parsed.data?.test) {
        setError(parsed.errorMessage || "Could not grade written paper.");
        return;
      }
      const updatedTest = parsed.data.test;
      setTests((prev) =>
        prev.map((t) => (t.id === updatedTest.id ? updatedTest : t))
      );
      setPaperPhoto(null);
      setPaperNotes("");
    } catch {
      setError("Network error while analyzing your answer paper.");
    } finally {
      setSubmitting(false);
    }
  };

  const speakPhrase = (text: string, rate = 0.82, langCode = "hi-IN") => {
    speakCalmly(text, { langCode, rate, pitch: 0.91, volume: 0.85 });
  };

  const currentOralQuestion =
    effectiveMode === "oral_duolingo"
      ? activeTest?.questions[oralIdx]
      : undefined;

  const {
    listening: oralListening,
    transcribing: oralTranscribing,
    elapsedSeconds: oralElapsedSeconds,
    audioLevel: oralAudioLevel,
    micError: oralMicError,
    setMicError: setOralMicError,
    toggleRecording: toggleOralMic,
    cancelRecording: cancelOralMic,
  } = useCalmMicRecorder({
    micLang: oralMicLang,
    language,
    contextHint: currentOralQuestion?.sanskritSnippet
      ? `Sanskrit shloka/phrase to recite: ${currentOralQuestion.sanskritSnippet}`
      : currentOralQuestion?.promptEn,
    onTranscript: (spokenText) => {
      setOralTranscript(spokenText);
    },
  });

  const handleEvaluateOralStep = async () => {
    if (!activeTest) return;
    const q = activeTest.questions[oralIdx];
    if (!q || !oralTranscript.trim()) return;
    unlockCalmAudio();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/tests/evaluate-oral", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testId: activeTest.id,
          questionId: q.id,
          transcript: oralTranscript.trim(),
          language,
        }),
      });
      const parsed = await safeReadJsonResponse<{
        test?: TestAttempt;
        evaluation?: QuestionEvaluation;
        error?: string;
      }>(res);
      if (!parsed.ok || !parsed.data?.test || !parsed.data?.evaluation) {
        setError(parsed.errorMessage || "Could not evaluate voice response.");
        return;
      }
      const updatedTest = parsed.data.test;
      const evalResult = parsed.data.evaluation;
      setTests((prev) =>
        prev.map((t) => (t.id === updatedTest.id ? updatedTest : t))
      );
      setOralFeedback(evalResult);
      const spokenMsg =
        language === "hi" ? evalResult.feedbackHi : evalResult.feedbackEn;
      speakPhrase(spokenMsg, 0.95, language === "hi" ? "hi-IN" : "en-IN");
    } finally {
      setSubmitting(false);
    }
  };

  const currentOralQ =
    effectiveMode === "oral_duolingo"
      ? activeTest?.questions[oralIdx]
      : undefined;

  return (
    <div className="space-y-6">
      {/* Top Bar: Choose Chapter & Exam Mode */}
      <section className="manuscript-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="font-serif-display text-2xl font-semibold text-[#1f2421]">
              {language === "hi"
                ? "लिखित पेपर व मौखिक परीक्षा केंद्र"
                : "Written Paper & Oral Voice Exams"}
            </h1>
            <p className="mt-1 text-xs text-[#5c635e]">
              {language === "hi"
                ? "कागज पर लिखकर उत्तर फोटो अपलोड करें, Duolingo-शैली में बोलकर परीक्षा दें, या त्वरित क्विज़ हल करें।"
                : "Write answers on paper & upload a photo for AI grading, take a Duolingo-style voice test, or run a quick quiz."}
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

            <select
              value={generateMode}
              onChange={(e) => setGenerateMode(e.target.value as TestMode)}
              className="rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3 py-2 text-xs font-semibold text-[#1f2421]"
            >
              <option value="written_paper">Written Exam (Paper Photo)</option>
              <option value="oral_duolingo">Oral Test (Voice Challenge)</option>
              <option value="mcq">Quick Quiz (MCQ)</option>
            </select>

            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerateTest(generateMode)}
              className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {generating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {language === "hi" ? "नई परीक्षा बनाएँ" : "Create Test"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left List of Tests */}
        <div className="manuscript-card rounded-2xl p-4 lg:col-span-4">
          <h2 className="mb-3 border-b border-[#e4e2dc] pb-2 text-sm font-semibold text-[#1f2421]">
            {language === "hi" ? "परीक्षाएँ" : "Your Assessments"}
          </h2>
          <div className="space-y-2">
            {tests.map((t) => {
              const active = activeTest?.id === t.id;
              const modeBadge =
                t.mode === "written_paper"
                  ? "Paper Photo"
                  : t.mode === "oral_duolingo"
                  ? "Voice Test"
                  : "Quiz";
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveTestId(t.id);
                    setAnswers(t.answers || {});
                    setOralIdx(0);
                    setOralTranscript("");
                    setOralFeedback(null);
                    setError(null);
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    active
                      ? "border-[#2f5249] bg-[#ecf2f0]/70"
                      : "border-[#e4e2dc] bg-[#f7f6f2]/60 hover:bg-[#f1efea]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5c635e] border border-[#e4e2dc]">
                      {t.mode === "written_paper" ? (
                        <Camera className="h-3 w-3 text-[#2f5249]" />
                      ) : t.mode === "oral_duolingo" ? (
                        <Mic className="h-3 w-3 text-[#2f5249]" />
                      ) : (
                        <FileText className="h-3 w-3 text-[#2f5249]" />
                      )}
                      {modeBadge}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        t.status === "completed"
                          ? "bg-[#edf4f0] text-[#2e6b4e]"
                          : "bg-white text-[#5c635e] border border-[#e4e2dc]"
                      }`}
                    >
                      {t.status === "completed"
                        ? `${t.score ?? 0}%`
                        : language === "hi"
                        ? "बाकी"
                        : "Pending"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#1f2421]">
                    {t.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#5c635e]">
                    {t.chapterTitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Test Workspace */}
        <div className="manuscript-card rounded-2xl p-5 lg:col-span-8">
          {!activeTest ? (
            <p className="py-12 text-center text-sm text-[#5c635e]">
              Create a Written Paper Exam, Oral Voice Test, or Quiz above.
            </p>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e2dc] pb-4">
                <div>
                  <h2 className="font-serif-display text-xl font-semibold text-[#1f2421]">
                    {activeTest.title}
                  </h2>
                  <p className="text-xs text-[#5c635e]">
                    {activeTest.chapterTitle} • {activeTest.questions.length}{" "}
                    {language === "hi" ? "प्रश्न" : "questions"}
                  </p>
                </div>

                {activeTest.status === "completed" && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#2e6b4e]/30 bg-[#edf4f0] px-4 py-2 text-[#2e6b4e]">
                    <FileCheck2 className="h-5 w-5" />
                    <span className="text-lg font-bold">
                      {activeTest.score}%
                    </span>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-[#9b4a4a]/30 bg-[#fbf3f3] px-4 py-2.5 text-xs font-medium text-[#9b4a4a]">
                  {error}
                </div>
              )}

              {/* MODE 1: WRITTEN PAPER EXAM (UPLOAD PHOTO FOR AI GRADING) */}
              {effectiveMode === "written_paper" && (
                <div className="space-y-5">
                  <div className="space-y-3">
                    {activeTest.questions.map((q, idx) => {
                      const ev = activeTest.evaluations?.find(
                        (e) => e.questionId === q.id
                      );
                      return (
                        <div
                          key={q.id}
                          className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2]/70 p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-md border border-[#e4e2dc] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#2f5249]">
                              Q{idx + 1} • {q.maxMarks ?? 5} Marks
                            </span>
                            {ev && (
                              <span className="text-xs font-bold text-[#2e6b4e]">
                                {ev.marksAwarded ?? 0} / {ev.maxMarks ?? 5} Marks
                              </span>
                            )}
                          </div>
                          <p className="mt-2 text-sm font-semibold text-[#1f2421]">
                            {language === "hi" ? q.promptHi : q.promptEn}
                          </p>
                          {q.sanskritSnippet && (
                            <p className="font-devanagari mt-1 text-base font-medium text-[#2f5249]">
                              {q.sanskritSnippet}
                            </p>
                          )}

                          {ev && (
                            <div className="mt-3 space-y-1.5 rounded-xl border border-[#e4e2dc] bg-white p-3 text-xs">
                              {ev.studentResponseDetected && (
                                <p className="text-[#5c635e]">
                                  <span className="font-semibold text-[#1f2421]">
                                    Paper Read:
                                  </span>{" "}
                                  {ev.studentResponseDetected}
                                </p>
                              )}
                              <p className="text-[#1f2421]">
                                <span className="font-semibold text-[#2f5249]">
                                  Feedback:
                                </span>{" "}
                                {language === "hi" ? ev.feedbackHi : ev.feedbackEn}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {activeTest.status === "pending" ? (
                    <form onSubmit={handleSubmitWrittenPaper} className="space-y-4">
                      <CameraCapture
                        language={language}
                        title={
                          language === "hi"
                            ? "लिखित परीक्षा उत्तर-पुस्तिका की फोटो अपलोड करें"
                            : "Snap or upload a photo of your handwritten exam paper"
                        }
                        subtitle={
                          language === "hi"
                            ? "AI आपकी हस्तलिपि पढ़कर प्रत्येक प्रश्न के अंक और सुधार देगा।"
                            : "AI reads your handwritten paper and assigns marks for every question."
                        }
                        onFileSelected={(file) => setPaperPhoto(file)}
                      />

                      <textarea
                        rows={2}
                        value={paperNotes}
                        onChange={(e) => setPaperNotes(e.target.value)}
                        placeholder="Optional: add notes or typed clarifications alongside your paper photo..."
                        className="w-full rounded-xl border border-[#e4e2dc] bg-[#f7f6f2] px-3.5 py-2.5 text-sm outline-none focus:border-[#2f5249] focus:bg-white"
                      />

                      <button
                        type="submit"
                        disabled={submitting}
                        className="calm-primary-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Analyzing Handwritten Exam Paper...
                          </>
                        ) : (
                          <>
                            <FileCheck2 className="h-4 w-4" />
                            Submit Paper Photo & Calculate Score
                          </>
                        )}
                      </button>
                    </form>
                  ) : (
                    <div className="rounded-2xl border border-[#2f5249]/25 bg-[#ecf2f0]/50 p-4 space-y-3">
                      <p className="text-xs font-semibold uppercase text-[#2f5249]">
                        Overall Examiner Summary
                      </p>
                      <p className="text-sm text-[#1f2421]">
                        {language === "hi"
                          ? activeTest.paperSummaryHi
                          : activeTest.paperSummaryEn}
                      </p>
                      {activeTest.paperPhotoUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={activeTest.paperPhotoUrl}
                          alt="Graded answer paper"
                          className="max-h-60 w-full rounded-xl border border-[#e4e2dc] bg-white object-contain"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* MODE 2: DUOLINGO-STYLE ORAL VOICE TEST */}
              {effectiveMode === "oral_duolingo" && (
                <div className="space-y-5">
                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[#5c635e]">
                      <span>
                        Voice Challenge {oralIdx + 1} of{" "}
                        {activeTest.questions.length}
                      </span>
                      <span>
                        {(activeTest.evaluations ?? []).length} completed
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#e4e2dc]">
                      <div
                        className="h-full rounded-full bg-[#2f5249] transition-all"
                        style={{
                          width: `${Math.round(
                            ((oralIdx + 1) /
                              Math.max(1, activeTest.questions.length)) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  {currentOralQ && (
                    <div className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-[#e4e2dc] bg-white px-3 py-1 text-[11px] font-semibold uppercase text-[#2f5249]">
                          {currentOralQ.oralTaskKind || "recite"} •{" "}
                          {currentOralQ.skillTag}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              speakPhrase(
                                currentOralQ.sanskritSnippet ||
                                  currentOralQ.promptEn,
                                0.92,
                                "hi-IN"
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#1f2421] hover:bg-[#f1efea]"
                          >
                            <Volume2 className="h-4 w-4 text-[#2f5249]" />
                            Listen
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              speakPhrase(
                                currentOralQ.sanskritSnippet ||
                                  currentOralQ.promptEn,
                                0.62,
                                "hi-IN"
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e4e2dc] bg-white px-3 py-1.5 text-xs font-semibold text-[#5c635e] hover:bg-[#f1efea]"
                            title="Slow pronunciation"
                          >
                            <Turtle className="h-4 w-4 text-[#2f5249]" />
                            Slow
                          </button>
                        </div>
                      </div>

                      <p className="text-base font-semibold text-[#1f2421]">
                        {language === "hi"
                          ? currentOralQ.promptHi
                          : currentOralQ.promptEn}
                      </p>

                      {currentOralQ.sanskritSnippet && (
                        <div className="rounded-xl border border-[#e4e2dc] bg-white p-4 text-center">
                          <p className="font-devanagari text-xl font-semibold text-[#2f5249]">
                            {currentOralQ.sanskritSnippet}
                          </p>
                        </div>
                      )}

                      {/* Mic Input Area */}
                      <div className="flex flex-col items-center gap-3 pt-1">
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <select
                            value={oralMicLang}
                            onChange={(e) =>
                              setOralMicLang(
                                e.target.value as "hi-IN" | "en-IN"
                              )
                            }
                            className="rounded-xl border border-[#e4e2dc] bg-white px-3 py-2 text-xs font-semibold text-[#1f2421]"
                            aria-label="Microphone recognition language"
                          >
                            <option value="hi-IN">
                              Mic: Sanskrit / हिन्दी (Devanagari)
                            </option>
                            <option value="en-IN">Mic: English (en-IN)</option>
                          </select>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={oralTranscribing || submitting}
                              onClick={() => {
                                if (!oralListening) setOralTranscript("");
                                toggleOralMic();
                              }}
                              className={`inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold text-white transition ${
                                oralListening
                                  ? "bg-[#9b4a4a] hover:bg-[#863d3d]"
                                  : "calm-primary-btn"
                              } disabled:opacity-50`}
                            >
                              {oralTranscribing ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  Understanding Voice...
                                </>
                              ) : oralListening ? (
                                <>
                                  <Square className="h-3.5 w-3.5 fill-current" />
                                  <span>
                                    Stop ({formatMicDuration(oralElapsedSeconds)})
                                  </span>
                                  <span
                                    className="ml-1 inline-flex h-2 w-8 overflow-hidden rounded-full bg-white/25"
                                    aria-hidden="true"
                                  >
                                    <span
                                      className="h-full rounded-full bg-white transition-all duration-75"
                                      style={{
                                        width: `${Math.max(15, Math.round(oralAudioLevel * 100))}%`,
                                      }}
                                    />
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Mic className="h-4 w-4" />
                                  Tap to Speak Shloka
                                </>
                              )}
                            </button>

                            {oralListening && (
                              <button
                                type="button"
                                onClick={cancelOralMic}
                                title="Cancel recording"
                                className="inline-flex items-center justify-center rounded-2xl border border-[#e4e2dc] bg-white p-3 text-[#5c635e] hover:text-[#9b4a4a]"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {oralMicError && (
                          <div className="flex items-start justify-between gap-2 rounded-xl border border-[#e2c2bf] bg-[#fdf4f3] px-3 py-2 text-xs text-[#8f3f39]">
                            <p>{oralMicError}</p>
                            <button
                              type="button"
                              onClick={() => setOralMicError(null)}
                              className="shrink-0 font-semibold hover:underline"
                            >
                              Dismiss
                            </button>
                          </div>
                        )}

                        <textarea
                          rows={2}
                          value={oralTranscript}
                          onChange={(e) => setOralTranscript(e.target.value)}
                          placeholder="Your spoken Sanskrit shloka appears here as you speak (tap Stop when finished)..."
                          className="font-devanagari w-full rounded-xl border border-[#e4e2dc] bg-white px-4 py-2.5 text-base text-[#1f2421] outline-none focus:border-[#2f5249]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <button
                          type="button"
                          disabled={submitting || !oralTranscript.trim()}
                          onClick={() => void handleEvaluateOralStep()}
                          className="calm-primary-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
                        >
                          {submitting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          Check Spoken Answer
                        </button>

                        <div className="flex gap-2">
                          {oralIdx > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setOralIdx((i) => i - 1);
                                setOralFeedback(null);
                                setOralTranscript("");
                              }}
                              className="rounded-xl border border-[#e4e2dc] bg-white px-3.5 py-2 text-xs font-semibold text-[#5c635e]"
                            >
                              Previous
                            </button>
                          )}
                          {oralIdx < activeTest.questions.length - 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                setOralIdx((i) => i + 1);
                                setOralFeedback(null);
                                setOralTranscript("");
                              }}
                              className="rounded-xl border border-[#2f5249] bg-white px-4 py-2 text-xs font-semibold text-[#2f5249]"
                            >
                              Next Card →
                            </button>
                          )}
                        </div>
                      </div>

                      {oralFeedback && (
                        <div
                          className={`rounded-xl border p-4 text-xs ${
                            oralFeedback.isCorrect
                              ? "border-[#2e6b4e]/30 bg-[#edf4f0] text-[#1f2421]"
                              : "border-[#9b4a4a]/30 bg-[#fbf3f3] text-[#1f2421]"
                          }`}
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>
                              {oralFeedback.isCorrect
                                ? "Well spoken!"
                                : "Keep practicing"}
                            </span>
                            <span>
                              Accuracy: {oralFeedback.accuracyPct ?? 80}%
                            </span>
                          </div>
                          <p className="mt-1">
                            {language === "hi"
                              ? oralFeedback.feedbackHi
                              : oralFeedback.feedbackEn}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* MODE 3: QUICK QUIZ (MCQ) */}
              {effectiveMode === "mcq" && (
                <div className="space-y-4">
                  {activeTest.questions.map((q, idx) => {
                    const ev = activeTest.evaluations?.find(
                      (e) => e.questionId === q.id
                    );
                    const chosen =
                      activeTest.status === "completed"
                        ? activeTest.answers[q.id]
                        : answers[q.id];

                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-[#e4e2dc] bg-[#f7f6f2]/70 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md border border-[#e4e2dc] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#2f5249]">
                            Q{idx + 1} • {q.skillTag}
                          </span>
                          {ev && (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                ev.isCorrect
                                  ? "text-[#2e6b4e]"
                                  : "text-[#9b4a4a]"
                              }`}
                            >
                              {ev.isCorrect ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <XCircle className="h-4 w-4" />
                              )}
                              {ev.isCorrect ? "Correct" : "Review"}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-sm font-semibold text-[#1f2421]">
                          {language === "hi" ? q.promptHi : q.promptEn}
                        </p>
                        {q.sanskritSnippet && (
                          <p className="font-devanagari mt-1 text-base font-medium text-[#2f5249]">
                            {q.sanskritSnippet}
                          </p>
                        )}

                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {(q.options || []).map((opt) => {
                            const isSelected = chosen === opt;
                            const isRight =
                              activeTest.status === "completed" &&
                              opt === q.correctAnswer;
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={activeTest.status === "completed"}
                                onClick={() =>
                                  setAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: opt,
                                  }))
                                }
                                className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                                  isRight
                                    ? "border-[#2e6b4e] bg-[#edf4f0] text-[#2e6b4e]"
                                    : isSelected
                                    ? "border-[#2f5249] bg-[#ecf2f0] text-[#2f5249]"
                                    : "border-[#e4e2dc] bg-white text-[#1f2421] hover:bg-[#f1efea]"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {ev && (
                          <div className="mt-3 rounded-xl border border-[#e4e2dc] bg-white p-3 text-xs text-[#5c635e]">
                            <span className="font-semibold text-[#1f2421]">
                              Note:
                            </span>{" "}
                            {language === "hi" ? ev.feedbackHi : ev.feedbackEn}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {activeTest.status === "pending" && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleSubmitMcq()}
                      className="calm-primary-btn flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
                    >
                      {submitting ? "Grading..." : "Submit Quiz"}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
