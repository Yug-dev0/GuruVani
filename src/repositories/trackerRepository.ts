import crypto from "crypto";
import { LessonNotification, TrackerCategory, TrackerEntry } from "@/domain/types";
import { readDb, withDbWrite } from "./db";

export async function listTrackerEntries(userId: string): Promise<TrackerEntry[]> {
  const db = await readDb();
  return db.tracker
    .filter((t) => t.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export async function upsertTrackerEntry(
  input: Omit<TrackerEntry, "id" | "createdAt">
): Promise<TrackerEntry> {
  return withDbWrite((db) => {
    if (input.relatedId) {
      const existing = db.tracker.find(
        (t) =>
          t.userId === input.userId &&
          t.relatedId === input.relatedId &&
          t.category === input.category
      );
      if (existing) {
        existing.completed = input.completed;
        existing.date = input.date;
        if (input.notes !== undefined) existing.notes = input.notes;
        if (input.durationMinutes !== undefined) existing.durationMinutes = input.durationMinutes;
        return existing;
      }
    }
    const created: TrackerEntry = {
      ...input,
      id: `trk-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.tracker.unshift(created);
    return created;
  });
}

export async function toggleTrackerEntry(
  userId: string,
  entryId: string,
  completed: boolean
): Promise<TrackerEntry | null> {
  return withDbWrite((db) => {
    const entry = db.tracker.find((t) => t.id === entryId && t.userId === userId);
    if (!entry) return null;
    entry.completed = completed;
    return entry;
  });
}

export async function deleteTrackerEntry(
  userId: string,
  entryId: string
): Promise<boolean> {
  return withDbWrite((db) => {
    const before = db.tracker.length;
    db.tracker = db.tracker.filter((t) => !(t.id === entryId && t.userId === userId));
    return db.tracker.length < before;
  });
}

export async function listNotifications(userId: string): Promise<LessonNotification[]> {
  const db = await readDb();
  return db.notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createNotification(
  input: Omit<LessonNotification, "id" | "createdAt">
): Promise<LessonNotification> {
  return withDbWrite((db) => {
    const notif: LessonNotification = {
      ...input,
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(notif);
    return notif;
  });
}

export async function markNotificationRead(
  userId: string,
  notificationId?: string
): Promise<LessonNotification[]> {
  return withDbWrite((db) => {
    for (const n of db.notifications) {
      if (n.userId === userId && (!notificationId || n.id === notificationId)) {
        n.read = true;
      }
    }
    return db.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
}

export async function ensureDailyLessonNotification(
  userId: string,
  hasChapterTitle?: string
): Promise<LessonNotification | null> {
  const todayKey = new Date().toISOString().slice(0, 10);
  return withDbWrite((db) => {
    const alreadyToday = db.notifications.find(
      (n) =>
        n.userId === userId &&
        n.type === "lesson_reminder" &&
        n.createdAt.startsWith(todayKey)
    );
    if (alreadyToday) return null;
    const notif: LessonNotification = {
      id: `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      type: "lesson_reminder",
      titleEn: "Time to start your Sanskrit lesson!",
      titleHi: "संस्कृत पाठ शुरू करने का समय हो गया है!",
      messageEn: hasChapterTitle
        ? `Your Acharya is ready to teach "${hasChapterTitle}". Start a 15-minute lesson or verbal session now.`
        : "Your Acharya is ready. Upload a chapter photo/PDF or continue your regular lesson.",
      messageHi: hasChapterTitle
        ? `आचार्य "${hasChapterTitle}" पढ़ाने के लिए तैयार हैं। अभी १५ मिनट का पाठ या मौखिक अभ्यास आरम्भ करें।`
        : "आचार्य तैयार हैं। अध्याय की फोटो/PDF अपलोड करें या नियमित पाठ शुरू करें।",
      actionHref: "/chapters",
      read: false,
      scheduledFor: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(notif);
    return notif;
  });
}

export function countTrackerByCategory(
  entries: TrackerEntry[],
  category: TrackerCategory
): number {
  return entries.filter((e) => e.category === category && e.completed).length;
}
