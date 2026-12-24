import {
  ProgressAnalytics,
  QuestionEvaluation,
  SkillTag,
  TeachingLanguage,
  TestAttempt,
  TestMode,
  UserAccount,
} from "@/domain/types";
import { getChapterById, listChaptersByUser } from "@/repositories/chapterRepository";
import {
  createTestAttempt,
  getTestById,
  listHomeworkByUser,
  listTestsByUser,
  saveOralQuestionEvaluation,
  saveTestSubmission,
} from "@/repositories/assessmentRepository";
import { saveUploadedFile } from "@/repositories/db";
import {
  hasCorruptedDevanagari,
  stripOrphanDevanagariMarks,
} from "@/lib/devanagariClean";
import {
  listTrackerEntries,
  upsertTrackerEntry,
} from "@/repositories/trackerRepository";
import {
  evaluateOralAnswerWithAi,
  generateOralChallengeQuestionsWithAi,
  generateTestQuestionsWithAi,
  generateWrittenPaperQuestionsWithAi,
  gradeWrittenPaperWithAi,
} from "./aiService";

export async function generateChapterTest(params: {
  user: UserAccount;
  chapterId?: string;
  language: TeachingLanguage;
  mode?: TestMode;
  questionCount?: number;
}): Promise<TestAttempt> {
  const chapters = await listChaptersByUser(params.user.id);
  const targetChapter = params.chapterId
    ? await getChapterById(params.user.id, params.chapterId)
    : chapters[0] ?? null;

  const chapterTitle = targetChapter?.title || "Core Sanskrit Grammar & Subhashitani";
  const rawExtracted = targetChapter?.extractedText || "";
  const cleanShlokaBlock = (targetChapter?.shlokas || [])
    .map((s) => stripOrphanDevanagariMarks(s.sanskritDevanagari))
    .filter((line) => line && !hasCorruptedDevanagari(line))
    .join("\n");
  const cleanGuideBlock = [
    targetChapter?.fullChapterGuide?.completeExplanationEn,
    targetChapter?.fullChapterGuide?.completeExplanationHi,
    targetChapter?.summaries?.en?.overview,
    targetChapter?.summaries?.hi?.overview,
  ]
    .filter(Boolean)
    .join("\n");

  const chapterText =
    hasCorruptedDevanagari(rawExtracted) && (cleanShlokaBlock || cleanGuideBlock)
      ? `${cleanShlokaBlock}\n\n${cleanGuideBlock}`.trim()
      : stripOrphanDevanagariMarks(rawExtracted) ||
        cleanShlokaBlock ||
        "विद्या ददाति विनयम्। पृथिव्यां त्रीणि रत्नानि जलमन्नं सुभाषितम्। कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।";

  const mode: TestMode = params.mode ?? "mcq";

  const questions =
    mode === "written_paper"
      ? await generateWrittenPaperQuestionsWithAi({
          user: params.user,
          chapterTitle,
          chapterText,
        })
      : mode === "oral_duolingo"
      ? await generateOralChallengeQuestionsWithAi({
          user: params.user,
          chapterTitle,
          chapterText,
        })
      : await generateTestQuestionsWithAi({
          user: params.user,
          chapterTitle,
          chapterText,
          language: params.language,
          questionCount: params.questionCount ?? 4,
        });

  const modeLabel =
    mode === "written_paper"
      ? "Written Paper Exam"
      : mode === "oral_duolingo"
      ? "Oral Voice Challenge"
      : "Assessment";

  return createTestAttempt({
    userId: params.user.id,
    chapterId: targetChapter?.id,
    chapterTitle,
    title: `${chapterTitle} — ${modeLabel}`,
    mode,
    language: params.language,
    questions,
    answers: {},
    status: "pending",
    markedDone: false,
  });
}

export async function submitWrittenPaperPhoto(params: {
  user: UserAccount;
  testId: string;
  photoBuffer?: Buffer;
  photoFileName?: string;
  photoMimeType?: string;
  notes?: string;
  language: TeachingLanguage;
}): Promise<TestAttempt> {
  const test = await getTestById(params.user.id, params.testId);
  if (!test) throw new Error("Written test not found.");

  let paperPhotoUrl: string | undefined;
  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;

  if (params.photoBuffer && params.photoBuffer.length > 0) {
    const saved = await saveUploadedFile(
      params.user.id,
      "homework",
      params.photoFileName || "written-paper.jpg",
      params.photoBuffer
    );
    paperPhotoUrl = saved.publicUrl;
    imageBase64 = params.photoBuffer.toString("base64");
    imageMimeType = params.photoMimeType || "image/jpeg";
  }

  const graded = await gradeWrittenPaperWithAi({
    user: params.user,
    test,
    imageBase64,
    imageMimeType,
    notes: params.notes,
    language: params.language,
  });

  const answersMap: Record<string, string> = {};
  for (const ev of graded.evaluations) {
    answersMap[ev.questionId] = ev.studentResponseDetected || "Submitted on paper";
  }

  const updated = await saveTestSubmission(
    params.user.id,
    test.id,
    answersMap,
    graded.evaluations,
    graded.score,
    {
      paperPhotoUrl,
      paperSummaryEn: graded.summaryEn,
      paperSummaryHi: graded.summaryHi,
    }
  );
  if (!updated) throw new Error("Could not save written paper grade.");

  await upsertTrackerEntry({
    userId: params.user.id,
    date: new Date().toISOString().slice(0, 10),
    category: "test_done",
    title: `${updated.title} (${graded.score}%)`,
    relatedId: updated.id,
    chapterTitle: updated.chapterTitle,
    completed: true,
    notes: "Written answer paper graded by AI",
  });

  return updated;
}

export async function evaluateOralStep(params: {
  user: UserAccount;
  testId: string;
  questionId: string;
  transcript: string;
  language: TeachingLanguage;
}): Promise<{ test: TestAttempt; evaluation: QuestionEvaluation }> {
  const test = await getTestById(params.user.id, params.testId);
  if (!test) throw new Error("Oral test not found.");
  const question = test.questions.find((q) => q.id === params.questionId);
  if (!question) throw new Error("Oral question not found.");

  const evaluation = await evaluateOralAnswerWithAi({
    user: params.user,
    question,
    transcript: params.transcript,
    language: params.language,
  });

  const updated = await saveOralQuestionEvaluation(
    params.user.id,
    test.id,
    question.id,
    params.transcript,
    evaluation
  );
  if (!updated) throw new Error("Could not save oral evaluation.");

  if (updated.status === "completed") {
    await upsertTrackerEntry({
      userId: params.user.id,
      date: new Date().toISOString().slice(0, 10),
      category: "test_done",
      title: `${updated.title} (${updated.score ?? 0}%)`,
      relatedId: updated.id,
      chapterTitle: updated.chapterTitle,
      completed: true,
      notes: "Oral voice challenge completed",
    });
  }

  return { test: updated, evaluation };
}

export async function submitTestAnswers(params: {
  userId: string;
  testId: string;
  answers: Record<string, string>;
}): Promise<TestAttempt> {
  const test = await getTestById(params.userId, params.testId);
  if (!test) throw new Error("Test not found.");

  let correctCount = 0;
  const evaluations: QuestionEvaluation[] = test.questions.map((q) => {
    const userAns = (params.answers[q.id] || "").trim();
    const isCorrect =
      userAns.toLowerCase() === q.correctAnswer.trim().toLowerCase();
    if (isCorrect) correctCount += 1;

    return {
      questionId: q.id,
      isCorrect,
      feedbackEn: isCorrect
        ? `Correct! ${q.explanationEn}`
        : `Expected "${q.correctAnswer}". ${q.explanationEn}`,
      feedbackHi: isCorrect
        ? `सही उत्तर! ${q.explanationHi}`
        : `सही उत्तर "${q.correctAnswer}" है। ${q.explanationHi}`,
    };
  });

  const score = test.questions.length
    ? Math.round((correctCount / test.questions.length) * 100)
    : 0;

  const updated = await saveTestSubmission(
    params.userId,
    test.id,
    params.answers,
    evaluations,
    score
  );
  if (!updated) throw new Error("Failed to save test submission.");

  await upsertTrackerEntry({
    userId: params.userId,
    date: new Date().toISOString().slice(0, 10),
    category: "test_done",
    title: `${updated.title} (${score}%)`,
    relatedId: updated.id,
    chapterTitle: updated.chapterTitle,
    completed: true,
    notes: `Scored ${correctCount}/${test.questions.length}`,
  });

  return updated;
}

export async function computeProgressAnalytics(
  userId: string
): Promise<ProgressAnalytics> {
  const [chapters, tests, homework, tracker] = await Promise.all([
    listChaptersByUser(userId),
    listTestsByUser(userId),
    listHomeworkByUser(userId),
    listTrackerEntries(userId),
  ]);

  const totalLessons = chapters.reduce((acc, c) => acc + c.lessons.length, 0);
  const completedLessons = chapters.reduce(
    (acc, c) => acc + c.lessons.filter((l) => l.completed).length,
    0
  );

  const completedTests = tests.filter((t) => t.status === "completed");
  const averageTestScore = completedTests.length
    ? Math.round(
        completedTests.reduce((acc, t) => acc + (t.score ?? 0), 0) /
          completedTests.length
      )
    : 0;

  const checkedHomework = homework.filter((h) => h.crossCheck);
  const averageHomeworkScore = checkedHomework.length
    ? Math.round(
        checkedHomework.reduce(
          (acc, h) => acc + (h.crossCheck?.overallScore ?? 0),
          0
        ) / checkedHomework.length
      )
    : 0;

  const classesAttended = tracker.filter(
    (t) => t.category === "class_attended" && t.completed
  ).length;

  const activeDates = new Set(
    tracker.filter((t) => t.completed).map((t) => t.date)
  );
  const studyStreakDays = activeDates.size;

  const scoreTrend: ProgressAnalytics["scoreTrend"] = [
    ...completedTests.map((t) => ({
      date: (t.completedAt || t.createdAt).slice(0, 10),
      label: t.title.slice(0, 28),
      score: t.score ?? 0,
      kind: "test" as const,
    })),
    ...checkedHomework.map((h) => ({
      date: (h.crossCheck?.checkedAt || h.createdAt).slice(0, 10),
      label: h.title.slice(0, 28),
      score: h.crossCheck?.overallScore ?? 0,
      kind: "homework" as const,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const skills: SkillTag[] = [
    "Vocabulary",
    "Sandhi & Grammar",
    "Translation",
    "Comprehension",
  ];
  const skillBreakdown = skills.map((skill) => {
    let total = 0;
    let correct = 0;
    for (const test of completedTests) {
      for (const q of test.questions) {
        if (q.skillTag === skill) {
          total += 1;
          const ev = test.evaluations?.find((e) => e.questionId === q.id);
          if (ev?.isCorrect) correct += 1;
        }
      }
    }
    return {
      skill,
      attempts: total,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  });

  const chapterMastery = chapters.map((c) => {
    const done = c.lessons.filter((l) => l.completed).length;
    const progressPct = c.lessons.length
      ? Math.round((done / c.lessons.length) * 100)
      : 0;
    const chTests = completedTests.filter((t) => t.chapterId === c.id);
    const avg = chTests.length
      ? Math.round(
          chTests.reduce((acc, t) => acc + (t.score ?? 0), 0) / chTests.length
        )
      : null;
    return {
      chapterId: c.id,
      title: c.title,
      progressPct,
      averageScore: avg,
    };
  });

  const weakSkills = skillBreakdown
    .filter((s) => s.attempts > 0 && s.accuracy < 75)
    .map((s) => s.skill);
  const strongSkills = skillBreakdown
    .filter((s) => s.attempts > 0 && s.accuracy >= 75)
    .map((s) => s.skill);

  const pendingTests = tests.filter((t) => t.status === "pending").length;
  const pendingHw = homework.filter((h) => h.status === "assigned").length;

  return {
    totalChapters: chapters.length,
    completedLessons,
    totalLessons,
    testsCompleted: completedTests.length,
    averageTestScore,
    homeworkChecked: checkedHomework.length,
    averageHomeworkScore,
    classesAttended,
    studyStreakDays,
    scoreTrend,
    skillBreakdown,
    chapterMastery,
    diagnosticReportEn: {
      strengths: strongSkills.length
        ? [
            `Strong accuracy in ${strongSkills.join(", ")}.`,
            `${classesAttended} Sanskrit study sessions logged with ${completedLessons}/${totalLessons} lessons complete.`,
          ]
        : [
            `Active foundation built across ${chapters.length} Sanskrit chapter(s).`,
          ],
      weakAreas: weakSkills.length
        ? [
            `Needs targeted review in ${weakSkills.join(", ")} (below 75% accuracy).`,
            ...(pendingHw > 0
              ? [`${pendingHw} homework assignment(s) still awaiting camera upload.`]
              : []),
          ]
        : [
            pendingTests > 0
              ? `${pendingTests} pending test(s) ready to benchmark your mastery.`
              : "No weak skill clusters detected—keep advancing to harder Sandhi & Anvaya drills.",
          ],
      recommendations: [
        pendingHw > 0
          ? "Capture and upload a notebook photo for your pending homework so AI Acharya can verify handwriting & Sandhi."
          : "Generate a fresh homework practice sheet for your newest chapter.",
        "Spend 10 minutes with the Verbal Acharya practicing shloka pronunciation aloud.",
        weakSkills.includes("Sandhi & Grammar")
          ? "Revisit Lesson 2 (Pada-chheda & Vibhakti) before your next assessment."
          : "Take a chapter assessment to raise your overall mastery score.",
      ],
    },
    diagnosticReportHi: {
      strengths: strongSkills.length
        ? [
            `${strongSkills.join(", ")} में आपकी पकड़ मज़बूत है।`,
            `अब तक ${classesAttended} कक्षाएँ पूर्ण और ${completedLessons}/${totalLessons} पाठ समाप्त किए जा चुके हैं।`,
          ]
        : [`${chapters.length} संस्कृत अध्यायों पर अच्छा आरम्भिक अभ्यास।`],
      weakAreas: weakSkills.length
        ? [
            `${weakSkills.join(", ")} में अतिरिक्त अभ्यास की आवश्यकता है (७५% से कम)।`,
            ...(pendingHw > 0
              ? [`${pendingHw} गृहकार्य की कैमरा फोटो अपलोड होना शेष है।`]
              : []),
          ]
        : [
            pendingTests > 0
              ? `${pendingTests} परीक्षा अभी देनी बाकी है।`
              : "कोई बड़ा कमजोर क्षेत्र नहीं दिखा — अब कठिन सन्धि व अन्वय अभ्यास करें।",
          ],
      recommendations: [
        pendingHw > 0
          ? "लम्बित गृहकार्य की फोटो कैमरे से अपलोड करें ताकि आचार्य उसकी जाँच कर सकें।"
          : "नए अध्याय से नियमित गृहकार्य तैयार करें।",
        "मौखिक आचार्य के साथ १० मिनट श्लोक उच्चारण का अभ्यास करें।",
        "पाठ २ (पदच्छेद एवं विभक्ति) को दोहराकर अगली परीक्षा दें।",
      ],
    },
  };
}
