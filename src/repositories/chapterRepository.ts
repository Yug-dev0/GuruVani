import crypto from "crypto";
import { Chapter, ChapterSummary, TeachingLanguage } from "@/domain/types";
import {
  deleteDocById,
  getDocById,
  mutateDocById,
  queryDocsByUser,
  setDocById,
} from "./db";

export async function listChaptersByUser(userId: string): Promise<Chapter[]> {
  const chapters = await queryDocsByUser<Chapter>("chapters", userId);
  return chapters.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getChapterById(
  userId: string,
  chapterId: string
): Promise<Chapter | null> {
  const chapter = await getDocById<Chapter>("chapters", chapterId);
  return chapter && chapter.userId === userId ? chapter : null;
}

export async function createChapter(
  input: Omit<Chapter, "id" | "createdAt">
): Promise<Chapter> {
  const chapter: Chapter = {
    ...input,
    id: `chap-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  chapter.lessons = chapter.lessons.map((l, idx) => ({
    ...l,
    id: l.id || `less-${chapter.id}-${idx + 1}`,
    chapterId: chapter.id,
  }));
  return setDocById("chapters", chapter, true);
}

export async function saveChapterSummary(
  userId: string,
  chapterId: string,
  language: TeachingLanguage,
  summary: ChapterSummary
): Promise<Chapter | null> {
  return mutateDocById<Chapter>("chapters", chapterId, (chapter) => {
    if (chapter.userId !== userId) return null;
    chapter.summaries[language] = summary;
    return chapter;
  });
}

export async function toggleLessonCompletion(
  userId: string,
  chapterId: string,
  lessonId: string,
  completed: boolean
): Promise<Chapter | null> {
  return mutateDocById<Chapter>("chapters", chapterId, (chapter) => {
    if (chapter.userId !== userId) return null;
    const lesson = chapter.lessons.find((l) => l.id === lessonId);
    if (!lesson) return null;
    lesson.completed = completed;
    lesson.completedAt = completed ? new Date().toISOString() : undefined;
    return chapter;
  });
}

export async function deleteChapter(userId: string, chapterId: string): Promise<boolean> {
  const existing = await getChapterById(userId, chapterId);
  if (!existing) return false;
  return deleteDocById("chapters", chapterId);
}

export async function updateChapterDeepAnalysis(
  userId: string,
  chapterId: string,
  patch: Pick<
    Chapter,
    "extractedText" | "summaries" | "fullChapterGuide" | "shlokas" | "aiEngineUsed"
  >
): Promise<Chapter | null> {
  return mutateDocById<Chapter>("chapters", chapterId, (chapter) => {
    if (chapter.userId !== userId) return null;
    chapter.extractedText = patch.extractedText;
    chapter.summaries = patch.summaries;
    chapter.fullChapterGuide = patch.fullChapterGuide;
    chapter.shlokas = patch.shlokas;
    chapter.aiEngineUsed = patch.aiEngineUsed;
    return chapter;
  });
}
