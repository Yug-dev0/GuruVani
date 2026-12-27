import path from "path";
import {
  Chapter,
  ChapterSourceType,
  TeachingLanguage,
  UserAccount,
} from "@/domain/types";
import { extractPdfText, splitTextbookIntoChapters } from "@/lib/pdfExtractor";
import { detectVerifiedUploadType } from "@/lib/fileValidation";
import { readUploadedFileBuffer, saveUploadedFile } from "@/repositories/db";
import {
  createChapter,
  getChapterById,
  saveChapterSummary,
  toggleLessonCompletion,
  updateChapterDeepAnalysis,
} from "@/repositories/chapterRepository";
import { createHomeworkAssignment } from "@/repositories/assessmentRepository";
import {
  createNotification,
  upsertTrackerEntry,
} from "@/repositories/trackerRepository";
import {
  analyzeTextbookPdfWithAi,
  analyzeUploadedChapterWithAi,
  generateSummaryInLanguage,
  uploadPdfToGeminiFiles,
} from "./aiService";

export async function processUploadedChapter(params: {
  user: UserAccount;
  fileName: string;
  mimeType: string;
  buffer?: Buffer;
  pdfFileUri?: string;
  titleHint: string;
  preferredLanguage: TeachingLanguage;
  splitMode?: "single" | "textbook";
}): Promise<{ chapter: Chapter; chapters: Chapter[] }> {
  let isPdf = false;
  let isImage = false;
  let publicFileUrl = "";

  if (params.buffer && params.buffer.length > 0) {
    const verified = detectVerifiedUploadType(params.buffer, ["pdf", "image"]);
    if (!verified) {
      throw new Error(
        "Unsupported or invalid file contents. Please upload a real PDF or JPG/PNG/WebP chapter photo."
      );
    }
    isPdf = verified.kind === "pdf";
    isImage = verified.kind === "image";

    const saved = await saveUploadedFile(
      params.user.id,
      "chapters",
      params.fileName,
      params.buffer
    );
    publicFileUrl = saved.publicUrl;
  } else if (params.pdfFileUri) {
    isPdf = true;
  } else {
    throw new Error("Please upload a valid PDF or chapter photo.");
  }

  let extractedPdfText = "";
  let pdfPages: string[] = [];
  let pdfBase64: string | undefined;
  let pdfFileUri: string | undefined = params.pdfFileUri;
  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;

  if (isPdf) {
    if (params.buffer && params.buffer.length > 0) {
      const pdfRes = await extractPdfText(params.buffer);
      extractedPdfText = pdfRes.text;
      pdfPages = pdfRes.pages;
      if (!pdfFileUri) {
        if (params.buffer.length <= 15 * 1024 * 1024) {
          pdfBase64 = params.buffer.toString("base64");
        } else {
          pdfFileUri = await uploadPdfToGeminiFiles(
            params.user,
            params.buffer,
            params.fileName
          );
        }
      }
    }
  } else if (isImage && params.buffer) {
    imageBase64 = params.buffer.toString("base64");
    imageMimeType = params.mimeType || "image/jpeg";
  }

  const sourceType: ChapterSourceType = isPdf ? "pdf" : "photo";
  const bookTitle =
    params.titleHint.trim() || params.fileName.replace(/\.[^.]+$/, "");

  // Strictly respect user's splitMode choice; do not force single-chapter PDFs (>= 6 pages) into textbook splitting
  const isTextbook = isPdf && params.splitMode === "textbook";

  const createdChapters: Chapter[] = [];

  if (isTextbook) {
    const bookChapters = await analyzeTextbookPdfWithAi({
      user: params.user,
      bookTitle,
      fileName: params.fileName,
      extractedPdfText,
      pdfBase64,
      pdfFileUri,
      preferredLanguage: params.preferredLanguage,
    });

    if (bookChapters && bookChapters.length > 0) {
      for (let i = 0; i < bookChapters.length; i++) {
        const generated = bookChapters[i];
        const chNum = i + 1;
        const chapter = await createChapter({
          userId: params.user.id,
          title: generated.title,
          sanskritTitle: generated.sanskritTitle,
          bookTitle,
          chapterNumber: chNum,
          sourceType,
          fileName: params.fileName,
          fileUrl: publicFileUrl,
          mimeType: params.mimeType,
          extractedText: generated.extractedText,
          preferredLanguage: params.preferredLanguage,
          summaries: {
            en: generated.summaryEn,
            hi: generated.summaryHi,
          },
          fullChapterGuide: generated.fullChapterGuide,
          shlokas: generated.shlokas,
          lessons: generated.lessons.map((l, idx) => ({
            ...l,
            id: `less-${Date.now()}-${chNum}-${idx + 1}`,
            chapterId: "",
          })),
          aiEngineUsed: generated.engineUsed,
        });
        createdChapters.push(chapter);
      }
    }
  }

  if (createdChapters.length === 0) {
    const chunks = isTextbook
      ? splitTextbookIntoChapters(pdfPages, bookTitle, 4)
      : [
          {
            chapterNumber: 1,
            titleHint: bookTitle,
            text: extractedPdfText,
          },
        ];

    for (let i = 0; i < chunks.length; i += 2) {
      const batch = chunks.slice(i, i + 2);
      const generatedBatch = await Promise.all(
        batch.map((chunk) => {
          const hasCleanText = chunk.text.trim().length >= 80;
          return analyzeUploadedChapterWithAi({
            user: params.user,
            titleHint: chunk.titleHint,
            fileName: params.fileName,
            extractedPdfText: chunk.text,
            // Only attach binary PDF if text extraction failed/empty or single-chapter mode
            pdfBase64: chunks.length === 1 || !hasCleanText ? pdfBase64 : undefined,
            pdfFileUri: chunks.length === 1 || !hasCleanText ? pdfFileUri : undefined,
            imageBase64,
            imageMimeType,
            preferredLanguage: params.preferredLanguage,
          }).then((generated) => ({ chunk, generated }));
        })
      );

      for (const { chunk, generated } of generatedBatch) {
        const chapter = await createChapter({
          userId: params.user.id,
          title: generated.title,
          sanskritTitle: generated.sanskritTitle,
          bookTitle: chunks.length > 1 ? bookTitle : undefined,
          chapterNumber: chunk.chapterNumber,
          sourceType,
          fileName: params.fileName,
          fileUrl: publicFileUrl,
          mimeType: params.mimeType,
          extractedText: generated.extractedText,
          preferredLanguage: params.preferredLanguage,
          summaries: {
            en: generated.summaryEn,
            hi: generated.summaryHi,
          },
          fullChapterGuide: generated.fullChapterGuide,
          shlokas: generated.shlokas,
          lessons: generated.lessons.map((l, idx) => ({
            ...l,
            id: `less-${Date.now()}-${chunk.chapterNumber}-${idx + 1}`,
            chapterId: "",
          })),
          aiEngineUsed: generated.engineUsed,
        });

        createdChapters.push(chapter);
      }
    }
  }

  const primaryChapter = createdChapters[0];

  // Auto-generate a regular homework sheet for the first/uploaded chapter
  const dueDate = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10);
  await createHomeworkAssignment({
    userId: params.user.id,
    chapterId: primaryChapter.id,
    chapterTitle: primaryChapter.title,
    title: `Chapter Practice: ${primaryChapter.title}`,
    dueDate,
    tasksEn: [
      `Write 1 key Sanskrit verse/sentence from "${primaryChapter.title}" in neat Devanagari script.`,
      "Perform Pada-chheda (word split) on at least 2 compound Sanskrit words.",
      "Write a short 3-line summary in your own words (English or Hindi).",
    ],
    tasksHi: [
      `"${primaryChapter.title}" से १ प्रमुख संस्कृत श्लोक/वाक्य स्वच्छ देवनागरी में लिखें।`,
      "कम से कम २ संयुक्त संस्कृत पदों का सन्धि-विच्छेद (पदच्छेद) लिखें।",
      "अपने शब्दों में ३ पंक्तियों का सारांश (हिन्दी या अंग्रेजी में) लिखें।",
    ],
    status: "assigned",
    markedDone: false,
  });

  await createNotification({
    userId: params.user.id,
    type: "lesson_reminder",
    titleEn:
      createdChapters.length > 1
        ? `Textbook Ready (${createdChapters.length} Chapters): ${bookTitle}`
        : `Chapter Ready: ${primaryChapter.title}`,
    titleHi:
      createdChapters.length > 1
        ? `पुस्तक के ${createdChapters.length} अध्याय तैयार हैं: ${bookTitle}`
        : `अध्याय तैयार है: ${primaryChapter.title}`,
    messageEn:
      "Bilingual summary, shloka explanations, regular lessons, and homework are ready. Start Lesson 1 now!",
    messageHi:
      "द्विभाषी सारांश, श्लोक व्याख्या, नियमित पाठ और गृहकार्य तैयार हैं। पाठ १ अभी शुरू करें!",
    actionHref: "/chapters",
    read: false,
    scheduledFor: new Date().toISOString(),
  });

  return { chapter: primaryChapter, chapters: createdChapters };
}

export async function ensureChapterSummaryInLanguage(params: {
  user: UserAccount;
  chapterId: string;
  language: TeachingLanguage;
  forceRegenerate?: boolean;
}): Promise<Chapter> {
  const chapter = await getChapterById(params.user.id, params.chapterId);
  if (!chapter) {
    throw new Error("Chapter not found.");
  }

  if (!params.forceRegenerate && chapter.summaries[params.language]) {
    return chapter;
  }

  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;
  if (
    chapter.sourceType === "photo" &&
    chapter.fileUrl?.startsWith("/api/uploads/")
  ) {
    const segments = chapter.fileUrl.replace("/api/uploads/", "").split("/");
    const buf = await readUploadedFileBuffer(segments);
    if (buf) {
      imageBase64 = buf.toString("base64");
      imageMimeType = chapter.mimeType || "image/jpeg";
    }
  }

  const summary = await generateSummaryInLanguage({
    user: params.user,
    title: chapter.title,
    extractedText: chapter.extractedText,
    language: params.language,
    imageBase64,
    imageMimeType,
  });

  const updated = await saveChapterSummary(
    params.user.id,
    chapter.id,
    params.language,
    summary
  );
  if (!updated) throw new Error("Failed to save chapter summary.");
  return updated;
}

export async function setLessonCompleted(params: {
  userId: string;
  chapterId: string;
  lessonId: string;
  completed: boolean;
}): Promise<Chapter> {
  const updated = await toggleLessonCompletion(
    params.userId,
    params.chapterId,
    params.lessonId,
    params.completed
  );
  if (!updated) {
    throw new Error("Chapter or lesson not found.");
  }

  const lesson = updated.lessons.find((l) => l.id === params.lessonId);
  if (lesson) {
    await upsertTrackerEntry({
      userId: params.userId,
      date: new Date().toISOString().slice(0, 10),
      category: "class_attended",
      title: `${updated.title} — ${lesson.titleEn}`,
      relatedId: lesson.id,
      chapterTitle: updated.title,
      completed: params.completed,
      durationMinutes: 20,
      notes: params.completed ? "Lesson completed" : "Marked incomplete",
    });
  }

  return updated;
}

export function getMimeTypeFromFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

export async function reanalyzeChapterFullExplanation(params: {
  user: UserAccount;
  chapterId: string;
}): Promise<Chapter> {
  const chapter = await getChapterById(params.user.id, params.chapterId);
  if (!chapter) throw new Error("Chapter not found.");

  let extractedPdfText = chapter.extractedText || "";
  let pdfBase64: string | undefined;
  let pdfFileUri: string | undefined;
  let imageBase64: string | undefined;
  let imageMimeType: string | undefined;

  if (chapter.fileUrl?.startsWith("/api/uploads/")) {
    const segments = chapter.fileUrl.replace("/api/uploads/", "").split("/");
    const buf = await readUploadedFileBuffer(segments);
    if (buf) {
      if (chapter.sourceType === "pdf") {
        const pdfRes = await extractPdfText(buf);
        if (pdfRes.text) extractedPdfText = pdfRes.text;
        if (buf.length <= 15 * 1024 * 1024) {
          pdfBase64 = buf.toString("base64");
        } else {
          pdfFileUri = await uploadPdfToGeminiFiles(
            params.user,
            buf,
            chapter.fileName
          );
        }
      } else if (chapter.sourceType === "photo") {
        imageBase64 = buf.toString("base64");
        imageMimeType = chapter.mimeType || "image/jpeg";
      }
    }
  }

  const generated = await analyzeUploadedChapterWithAi({
    user: params.user,
    titleHint: chapter.title,
    fileName: chapter.fileName,
    extractedPdfText,
    pdfBase64,
    pdfFileUri,
    imageBase64,
    imageMimeType,
    preferredLanguage: chapter.preferredLanguage,
  });

  const updated = await updateChapterDeepAnalysis(params.user.id, chapter.id, {
    extractedText: generated.extractedText,
    summaries: {
      en: generated.summaryEn,
      hi: generated.summaryHi,
    },
    fullChapterGuide: generated.fullChapterGuide,
    shlokas: generated.shlokas,
    aiEngineUsed: generated.engineUsed,
  });

  if (!updated) throw new Error("Failed to update chapter explanation.");
  return updated;
}
