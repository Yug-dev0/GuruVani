import { TeachingLanguage, UserAccount, VoiceSession } from "@/domain/types";
import { getChapterById } from "@/repositories/chapterRepository";
import {
  appendVoiceTurns,
  getOrCreateVoiceSession,
} from "@/repositories/voiceRepository";
import { upsertTrackerEntry } from "@/repositories/trackerRepository";
import { generateTutorReplyWithAi } from "./aiService";

export async function sendVerbalTutorMessage(params: {
  user: UserAccount;
  message: string;
  chapterId?: string;
  language: TeachingLanguage;
}): Promise<VoiceSession> {
  const trimmed = params.message.trim();
  if (!trimmed) {
    throw new Error("Please speak or type a message for the Acharya.");
  }

  const chapter = params.chapterId
    ? await getChapterById(params.user.id, params.chapterId)
    : null;

  const session = await getOrCreateVoiceSession(
    params.user.id,
    params.language,
    chapter?.id,
    chapter?.title
  );

  const reply = await generateTutorReplyWithAi({
    user: params.user,
    message: trimmed,
    chapterTitle: chapter?.title,
    chapterExcerpt: chapter?.extractedText,
    language: params.language,
    history: session.turns.map((t) => ({ role: t.role, text: t.text })),
  });

  const updated = await appendVoiceTurns(params.user.id, session.id, [
    {
      role: "user",
      text: trimmed,
      language: params.language,
    },
    {
      role: "acharya",
      text: reply.text,
      sanskritQuote: reply.sanskritQuote,
      transliteration: reply.transliteration,
      language: params.language,
    },
  ]);

  if (!updated) {
    throw new Error("Could not update verbal session.");
  }

  // Record oral class attendance for today when conversing
  await upsertTrackerEntry({
    userId: params.user.id,
    date: new Date().toISOString().slice(0, 10),
    category: "class_attended",
    title: `Verbal Acharya Session${chapter ? `: ${chapter.title}` : ""}`,
    relatedId: `verbal-${new Date().toISOString().slice(0, 10)}-${chapter?.id || "general"}`,
    chapterTitle: chapter?.title || "General Sanskrit Practice",
    completed: true,
    durationMinutes: 15,
    notes: "Interactive voice & Q&A practice",
  });

  return updated;
}
