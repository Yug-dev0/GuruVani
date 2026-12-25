import crypto from "crypto";
import { LessonNotification, TrackerCategory, TrackerEntry } from "@/domain/types";
import { getFirestoreDb, isFirebaseConfigured, stripUndefined } from "@/lib/firebaseAdmin";
import { isPostgresConfigured } from "@/lib/postgresDb";
import {
  deleteDocById,
  getDocById,
  invalidateDbCache,
  mutateDocById,
  queryDocsByUser,
  setDocById,
  withDbWrite,
} from "./db";

export async function listTrackerEntries(userId: string): Promise<TrackerEntry[]> {
  const entries = await queryDocsByUser<TrackerEntry>("tracker", userId);
  return entries.sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
}

export async function upsertTrackerEntry(
  input: Omit<TrackerEntry, "id" | "createdAt">
): Promise<TrackerEntry> {
  if (input.relatedId) {
    const existingList = await queryDocsByUser<TrackerEntry>("tracker", input.userId);
    const existing = existingList.find(
      (t) => t.relatedId === input.relatedId && t.category === input.category
    );
    if (existing) {
      const updated: TrackerEntry = {
        ...existing,
        completed: input.completed,
        date: input.date,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        durationMinutes:
          input.durationMinutes !== undefined
            ? input.durationMinutes
            : existing.durationMinutes,
      };
      return setDocById("tracker", updated);
    }
  }
  const created: TrackerEntry = {
    ...input,
    id: `trk-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  return setDocById("tracker", created, true);
}

export async function toggleTrackerEntry(
  userId: string,
  entryId: string,
  completed: boolean
): Promise<TrackerEntry | null> {
  return mutateDocById<TrackerEntry>("tracker", entryId, (entry) => {
    if (entry.userId !== userId) return null;
    entry.completed = completed;
    return entry;
  });
}

export async function deleteTrackerEntry(
  userId: string,
  entryId: string
): Promise<boolean> {
  const existing = await getDocById<TrackerEntry>("tracker", entryId);
  if (!existing || existing.userId !== userId) return false;
  return deleteDocById("tracker", entryId);
}

export async function listNotifications(userId: string): Promise<LessonNotification[]> {
  const list = await queryDocsByUser<LessonNotification>("notifications", userId);
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createNotification(
  input: Omit<LessonNotification, "id" | "createdAt">
): Promise<LessonNotification> {
  const notif: LessonNotification = {
    ...input,
    id: `notif-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  };
  return setDocById("notifications", notif, true);
}

export async function markNotificationRead(
  userId: string,
  notificationId?: string
): Promise<LessonNotification[]> {
  if (isPostgresConfigured()) {
    const list = await queryDocsByUser<LessonNotification>("notifications", userId);
    const toUpdate = list.filter(
      (n) => !n.read && (!notificationId || n.id === notificationId)
    );
    await Promise.all(
      toUpdate.map((n) => {
        n.read = true;
        return setDocById("notifications", n);
      })
    );
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  if (isFirebaseConfigured()) {
    const list = await queryDocsByUser<LessonNotification>("notifications", userId);
    const toUpdate = list.filter(
      (n) => !n.read && (!notificationId || n.id === notificationId)
    );
    if (toUpdate.length > 0) {
      const db = getFirestoreDb();
      const batch = db.batch();
      for (const n of toUpdate) {
        n.read = true;
        batch.set(
          db.collection("guruvani_notifications").doc(n.id),
          stripUndefined(n) as unknown as Record<string, unknown>
        );
      }
      await batch.commit();
      invalidateDbCache("notifications", undefined, userId);
    }
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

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
  const existing = await queryDocsByUser<LessonNotification>("notifications", userId);
  const alreadyToday = existing.find(
    (n) => n.type === "lesson_reminder" && n.createdAt.startsWith(todayKey)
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
  return setDocById("notifications", notif, true);
}

export function countTrackerByCategory(
  entries: TrackerEntry[],
  category: TrackerCategory
): number {
  return entries.filter((e) => e.category === category && e.completed).length;
}
