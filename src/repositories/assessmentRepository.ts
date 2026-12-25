import crypto from "crypto";
import {
  HomeworkAssignment,
  HomeworkCrossCheck,
  QuestionEvaluation,
  TestAttempt,
} from "@/domain/types";
import {
  getDocById,
  mutateDocById,
  queryDocsByUser,
  setDocById,
} from "./db";

export async function listTestsByUser(userId: string): Promise<TestAttempt[]> {
  const tests = await queryDocsByUser<TestAttempt>("tests", userId);
  return tests.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getTestById(
  userId: string,
  testId: string
): Promise<TestAttempt | null> {
  const test = await getDocById<TestAttempt>("tests", testId);
  return test && test.userId === userId ? test : null;
}

export async function createTestAttempt(
  input: Omit<TestAttempt, "id" | "createdAt">
): Promise<TestAttempt> {
  const test: TestAttempt = {
    ...input,
    id: `test-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  return setDocById("tests", test, true);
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
  return mutateDocById<TestAttempt>("tests", testId, (test) => {
    if (test.userId !== userId) return null;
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
  return mutateDocById<TestAttempt>("tests", testId, (test) => {
    if (test.userId !== userId) return null;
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
  return mutateDocById<TestAttempt>("tests", testId, (test) => {
    if (test.userId !== userId) return null;
    test.markedDone = markedDone;
    return test;
  });
}

export async function listHomeworkByUser(userId: string): Promise<HomeworkAssignment[]> {
  const homework = await queryDocsByUser<HomeworkAssignment>("homework", userId);
  return homework.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getHomeworkById(
  userId: string,
  homeworkId: string
): Promise<HomeworkAssignment | null> {
  const hw = await getDocById<HomeworkAssignment>("homework", homeworkId);
  return hw && hw.userId === userId ? hw : null;
}

export async function createHomeworkAssignment(
  input: Omit<HomeworkAssignment, "id" | "createdAt">
): Promise<HomeworkAssignment> {
  const hw: HomeworkAssignment = {
    ...input,
    id: `hw-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  return setDocById("homework", hw, true);
}

export async function saveHomeworkSubmission(
  userId: string,
  homeworkId: string,
  photoUrl: string | undefined,
  notes: string | undefined,
  crossCheck: HomeworkCrossCheck
): Promise<HomeworkAssignment | null> {
  return mutateDocById<HomeworkAssignment>("homework", homeworkId, (hw) => {
    if (hw.userId !== userId) return null;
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
  return mutateDocById<HomeworkAssignment>("homework", homeworkId, (hw) => {
    if (hw.userId !== userId) return null;
    hw.markedDone = markedDone;
    return hw;
  });
}
