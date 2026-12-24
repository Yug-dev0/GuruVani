import crypto from "crypto";
import {
  HomeworkAssignment,
  HomeworkCrossCheck,
  QuestionEvaluation,
  TestAttempt,
} from "@/domain/types";
import { readDb, withDbWrite } from "./db";

export async function listTestsByUser(userId: string): Promise<TestAttempt[]> {
  const db = await readDb();
  return db.tests
    .filter((t) => t.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getTestById(
  userId: string,
  testId: string
): Promise<TestAttempt | null> {
  const db = await readDb();
  return db.tests.find((t) => t.id === testId && t.userId === userId) ?? null;
}

export async function createTestAttempt(
  input: Omit<TestAttempt, "id" | "createdAt">
): Promise<TestAttempt> {
  return withDbWrite((db) => {
    const test: TestAttempt = {
      ...input,
      id: `test-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.tests.unshift(test);
    return test;
  });
}

export async function saveTestSubmission(
  userId: string,
  testId: string,
  answers: Record<string, string>,
  evaluations: QuestionEvaluation[],
  score: number,
  extra?: {
    paperPhotoUrl?: string;
    paperSummaryEn?: string;
    paperSummaryHi?: string;
  }
): Promise<TestAttempt | null> {
  return withDbWrite((db) => {
    const test = db.tests.find((t) => t.id === testId && t.userId === userId);
    if (!test) return null;
    test.answers = answers;
    test.evaluations = evaluations;
    test.score = score;
    if (extra?.paperPhotoUrl) test.paperPhotoUrl = extra.paperPhotoUrl;
    if (extra?.paperSummaryEn) test.paperSummaryEn = extra.paperSummaryEn;
    if (extra?.paperSummaryHi) test.paperSummaryHi = extra.paperSummaryHi;
    test.status = "completed";
    test.markedDone = true;
    test.completedAt = new Date().toISOString();
    return test;
  });
}

export async function saveOralQuestionEvaluation(
  userId: string,
  testId: string,
  questionId: string,
  transcript: string,
  evaluation: QuestionEvaluation
): Promise<TestAttempt | null> {
  return withDbWrite((db) => {
    const test = db.tests.find((t) => t.id === testId && t.userId === userId);
    if (!test) return null;
    test.answers[questionId] = transcript;
    const prevEvals = (test.evaluations ?? []).filter(
      (e) => e.questionId !== questionId
    );
    test.evaluations = [...prevEvals, evaluation];

    // If all oral questions are answered, finalize overall test score
    if (test.evaluations.length >= test.questions.length) {
      const avg = Math.round(
        test.evaluations.reduce(
          (acc, e) => acc + (e.accuracyPct ?? (e.isCorrect ? 100 : 40)),
          0
        ) / test.questions.length
      );
      test.score = avg;
      test.status = "completed";
      test.markedDone = true;
      test.completedAt = new Date().toISOString();
    }
    return test;
  });
}

export async function setTestMarkedDone(
  userId: string,
  testId: string,
  markedDone: boolean
): Promise<TestAttempt | null> {
  return withDbWrite((db) => {
    const test = db.tests.find((t) => t.id === testId && t.userId === userId);
    if (!test) return null;
    test.markedDone = markedDone;
    return test;
  });
}

export async function listHomeworkByUser(userId: string): Promise<HomeworkAssignment[]> {
  const db = await readDb();
  return db.homework
    .filter((h) => h.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getHomeworkById(
  userId: string,
  homeworkId: string
): Promise<HomeworkAssignment | null> {
  const db = await readDb();
  return db.homework.find((h) => h.id === homeworkId && h.userId === userId) ?? null;
}

export async function createHomeworkAssignment(
  input: Omit<HomeworkAssignment, "id" | "createdAt">
): Promise<HomeworkAssignment> {
  return withDbWrite((db) => {
    const hw: HomeworkAssignment = {
      ...input,
      id: `hw-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.homework.unshift(hw);
    return hw;
  });
}

export async function saveHomeworkSubmission(
  userId: string,
  homeworkId: string,
  photoUrl: string | undefined,
  notes: string | undefined,
  crossCheck: HomeworkCrossCheck
): Promise<HomeworkAssignment | null> {
  return withDbWrite((db) => {
    const hw = db.homework.find((h) => h.id === homeworkId && h.userId === userId);
    if (!hw) return null;
    if (photoUrl) hw.submissionPhotoUrl = photoUrl;
    if (notes !== undefined) hw.submissionNotes = notes;
    hw.crossCheck = crossCheck;
    hw.status = "checked";
    hw.markedDone = true;
    return hw;
  });
}

export async function setHomeworkMarkedDone(
  userId: string,
  homeworkId: string,
  markedDone: boolean
): Promise<HomeworkAssignment | null> {
  return withDbWrite((db) => {
    const hw = db.homework.find((h) => h.id === homeworkId && h.userId === userId);
    if (!hw) return null;
    hw.markedDone = markedDone;
    return hw;
  });
}
