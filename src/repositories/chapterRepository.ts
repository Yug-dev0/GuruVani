import crypto from "crypto";
import { Chapter, ChapterSummary, TeachingLanguage } from "@/domain/types";
import { readDb, withDbWrite } from "./db";

export async function listChaptersByUser(userId: string): Promise<Chapter[]> {
  const db = await readDb();
  return db.chapters
    .filter((c) => c.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getChapterById(
  userId: string,
  chapterId: string
): Promise<Chapter | null> {
  const db = await readDb();
  return db.chapters.find((c) => c.id === chapterId && c.userId === userId) ?? null;
}

export async function createChapter(
  input: Omit<Chapter, "id" | "createdAt">
): Promise<Chapter> {
  return withDbWrite((db) => {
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
    db.chapters.unshift(chapter);
    return chapter;
  });
}

export async function saveChapterSummary(
  userId: string,
  chapterId: string,
  language: TeachingLanguage,
  summary: ChapterSummary
): Promise<Chapter | null> {
  return withDbWrite((db) => {
    const chapter = db.chapters.find((c) => c.id === chapterId && c.userId === userId);
    if (!chapter) return null;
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
  return withDbWrite((db) => {
    const chapter = db.chapters.find((c) => c.id === chapterId && c.userId === userId);
    if (!chapter) return null;
    const lesson = chapter.lessons.find((l) => l.id === lessonId);
    if (!lesson) return null;
    lesson.completed = completed;
    lesson.completedAt = completed ? new Date().toISOString() : undefined;
    return chapter;
  });
}

export async function deleteChapter(userId: string, chapterId: string): Promise<boolean> {
  return withDbWrite((db) => {
    const before = db.chapters.length;
    db.chapters = db.chapters.filter((c) => !(c.id === chapterId && c.userId === userId));
    return db.chapters.length < before;
  });
}

export async function updateChapterDeepAnalysis(
  userId: string,
  chapterId: string,
  patch: Pick<
    Chapter,
    "extractedText" | "summaries" | "fullChapterGuide" | "shlokas" | "aiEngineUsed"
  >
): Promise<Chapter | null> {
  return withDbWrite((db) => {
    const chapter = db.chapters.find(
      (c) => c.id === chapterId && c.userId === userId
    );
    if (!chapter) return null;
    chapter.extractedText = patch.extractedText;
    chapter.summaries = patch.summaries;
    chapter.fullChapterGuide = patch.fullChapterGuide;
    chapter.shlokas = patch.shlokas;
    chapter.aiEngineUsed = patch.aiEngineUsed;
    return chapter;
  });
}
