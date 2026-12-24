import { TrackerCategory, TrackerEntry } from "@/domain/types";
import {
  setHomeworkMarkedDone,
  setTestMarkedDone,
} from "@/repositories/assessmentRepository";
import {
  createNotification,
  deleteTrackerEntry,
  listTrackerEntries,
  toggleTrackerEntry,
  upsertTrackerEntry,
} from "@/repositories/trackerRepository";

export async function addOrUpdateTrackerItem(params: {
  userId: string;
  category: TrackerCategory;
  title: string;
  date: string;
  completed: boolean;
  chapterTitle?: string;
  durationMinutes?: number;
  notes?: string;
}): Promise<TrackerEntry> {
  if (!params.title.trim()) {
    throw new Error("Please enter a title for the tracker entry.");
  }
  return upsertTrackerEntry({
    userId: params.userId,
    category: params.category,
    title: params.title.trim(),
    date: params.date || new Date().toISOString().slice(0, 10),
    completed: params.completed,
    chapterTitle: params.chapterTitle,
    durationMinutes: params.durationMinutes,
    notes: params.notes,
  });
}

export async function toggleTrackerOrAssessmentDone(params: {
  userId: string;
  kind: "tracker" | "test" | "homework";
  id: string;
  completed: boolean;
}): Promise<void> {
  if (params.kind === "tracker") {
    const updated = await toggleTrackerEntry(params.userId, params.id, params.completed);
    if (!updated) throw new Error("Tracker entry not found.");
    return;
  }

  if (params.kind === "test") {
    const test = await setTestMarkedDone(params.userId, params.id, params.completed);
    if (!test) throw new Error("Test not found.");
    await upsertTrackerEntry({
      userId: params.userId,
      date: new Date().toISOString().slice(0, 10),
      category: "test_done",
      title: test.title,
      relatedId: test.id,
      chapterTitle: test.chapterTitle,
      completed: params.completed,
    });
    return;
  }

  if (params.kind === "homework") {
    const hw = await setHomeworkMarkedDone(params.userId, params.id, params.completed);
    if (!hw) throw new Error("Homework not found.");
    await upsertTrackerEntry({
      userId: params.userId,
      date: new Date().toISOString().slice(0, 10),
      category: "homework_done",
      title: hw.title,
      relatedId: hw.id,
      chapterTitle: hw.chapterTitle,
      completed: params.completed,
    });
  }
}

export async function removeTrackerItem(userId: string, entryId: string): Promise<void> {
  const removed = await deleteTrackerEntry(userId, entryId);
  if (!removed) throw new Error("Entry not found.");
}

export async function getTrackerSnapshot(userId: string) {
  return listTrackerEntries(userId);
}

export async function triggerLessonReminderNotification(params: {
  userId: string;
  chapterTitle?: string;
}) {
  return createNotification({
    userId: params.userId,
    type: "lesson_reminder",
    titleEn: "Time to start your Sanskrit lesson!",
    titleHi: "संस्कृत पाठ शुरू करने का समय हो गया है!",
    messageEn: params.chapterTitle
      ? `Scheduled reminder: Start your regular lesson for "${params.chapterTitle}" now.`
      : "Scheduled reminder: Open GuruVani to start your Sanskrit lesson and daily practice.",
    messageHi: params.chapterTitle
      ? `नियमित अनुस्मारक: "${params.chapterTitle}" का पाठ अभी शुरू करें।`
      : "नियमित अनुस्मारक: अपना दैनिक संस्कृत पाठ शुरू करने के लिए गुरुवाणी खोलें।",
    actionHref: "/chapters",
    read: false,
    scheduledFor: new Date().toISOString(),
  });
}
