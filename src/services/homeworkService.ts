import {
  HomeworkAssignment,
  TeachingLanguage,
  UserAccount,
} from "@/domain/types";
import { getChapterById, listChaptersByUser } from "@/repositories/chapterRepository";
import {
  createHomeworkAssignment,
  getHomeworkById,
  saveHomeworkSubmission,
} from "@/repositories/assessmentRepository";
import { saveUploadedFile } from "@/repositories/db";
import { upsertTrackerEntry } from "@/repositories/trackerRepository";
import { crossCheckHomeworkWithAi } from "./aiService";

export async function generateRegularHomework(params: {
  user: UserAccount;
  chapterId?: string;
}): Promise<HomeworkAssignment> {
  const chapters = await listChaptersByUser(params.user.id);
  const chapter = params.chapterId
    ? await getChapterById(params.user.id, params.chapterId)
    : chapters[0] ?? null;

  const chapterTitle = chapter?.title || "Sanskrit Foundations";
  const shlokaLine =
    chapter?.shlokas[0]?.sanskritDevanagari.split("\n")[0] ||
    "विद्या ददाति विनयम्।";
  const dueDate = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10);

  return createHomeworkAssignment({
    userId: params.user.id,
    chapterId: chapter?.id,
    chapterTitle,
    title: `Handwritten Practice: ${chapterTitle}`,
    dueDate,
    tasksEn: [
      `Copy this Sanskrit line neatly in Devanagari: "${shlokaLine}"`,
      "Write the Pada-chheda (word-by-word split) and mark 2 Vibhakti/Sandhi rules.",
      "Write the meaning in English or Hindi underneath and capture a clear photo.",
    ],
    tasksHi: [
      `निम्न संस्कृत पंक्ति को देवनागरी में सुन्दर लिखें: "${shlokaLine}"`,
      "पदच्छेद लिखें और २ विभक्ति या सन्धि के नियम चिह्नित करें।",
      "नीचे हिन्दी या अंग्रेजी में अर्थ लिखें और स्पष्ट फोटो अपलोड करें।",
    ],
    status: "assigned",
    markedDone: false,
  });
}

export async function submitHomeworkPhotoAndCheck(params: {
  user: UserAccount;
  homeworkId: string;
  photoBuffer?: Buffer;
  photoFileName?: string;
  photoMimeType?: string;
  studentNotes?: string;
  language: TeachingLanguage;
}): Promise<HomeworkAssignment> {
  const hw = await getHomeworkById(params.user.id, params.homeworkId);
  if (!hw) throw new Error("Homework assignment not found.");

  let photoUrl: string | undefined;
  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;

  if (params.photoBuffer && params.photoBuffer.length > 0) {
    const saved = await saveUploadedFile(
      params.user.id,
      "homework",
      params.photoFileName || "homework-capture.jpg",
      params.photoBuffer
    );
    photoUrl = saved.publicUrl;
    imageBase64 = params.photoBuffer.toString("base64");
    imageMimeType = params.photoMimeType || "image/jpeg";
  }

  const crossCheck = await crossCheckHomeworkWithAi({
    user: params.user,
    homework: hw,
    imageBase64,
    imageMimeType,
    studentNotes: params.studentNotes,
    language: params.language,
  });

  const updated = await saveHomeworkSubmission(
    params.user.id,
    hw.id,
    photoUrl,
    params.studentNotes,
    crossCheck
  );
  if (!updated) throw new Error("Could not save homework check result.");

  await upsertTrackerEntry({
    userId: params.user.id,
    date: new Date().toISOString().slice(0, 10),
    category: "homework_done",
    title: `${updated.title} (${crossCheck.overallScore}%)`,
    relatedId: updated.id,
    chapterTitle: updated.chapterTitle,
    completed: true,
    notes: crossCheck.summaryEn.slice(0, 120),
  });

  return updated;
}
