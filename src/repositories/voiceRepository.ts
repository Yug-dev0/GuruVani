import crypto from "crypto";
import { TeachingLanguage, VoiceSession, VoiceTurn } from "@/domain/types";
import { readDb, withDbWrite } from "./db";

export async function listVoiceSessions(userId: string): Promise<VoiceSession[]> {
  const db = await readDb();
  return db.voiceSessions
    .filter((v) => v.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getOrCreateVoiceSession(
  userId: string,
  language: TeachingLanguage,
  chapterId?: string,
  chapterTitle?: string
): Promise<VoiceSession> {
  return withDbWrite((db) => {
    const existing = db.voiceSessions.find(
      (v) => v.userId === userId && (chapterId ? v.chapterId === chapterId : !v.chapterId)
    );
    if (existing) {
      existing.language = language;
      return existing;
    }
    const greeting: VoiceTurn = {
      id: `vt-${crypto.randomUUID().slice(0, 8)}`,
      role: "acharya",
      text:
        language === "hi"
          ? `नमस्ते! मैं आपका संस्कृत आचार्य हूँ। आज हम ${chapterTitle || "संस्कृत पाठ"} का अभ्यास करेंगे। बोलकर या लिखकर अपना प्रश्न पूछें।`
          : `Namaste! I am your Sanskrit Acharya. Today we can practice ${chapterTitle || "your Sanskrit lesson"}. Speak or type your question in English, Hindi, or Sanskrit.`,
      sanskritQuote: "अभ्यासात् जायते सिद्धिः।",
      transliteration: "abhyasat jayate siddhih",
      language,
      createdAt: new Date().toISOString(),
    };
    const session: VoiceSession = {
      id: `voice-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      chapterId,
      chapterTitle,
      language,
      turns: [greeting],
      updatedAt: new Date().toISOString(),
    };
    db.voiceSessions.unshift(session);
    return session;
  });
}

export async function appendVoiceTurns(
  userId: string,
  sessionId: string,
  turns: Array<Omit<VoiceTurn, "id" | "createdAt">>
): Promise<VoiceSession | null> {
  return withDbWrite((db) => {
    const session = db.voiceSessions.find(
      (v) => v.id === sessionId && v.userId === userId
    );
    if (!session) return null;
    const now = new Date().toISOString();
    for (const t of turns) {
      session.turns.push({
        ...t,
        id: `vt-${crypto.randomUUID().slice(0, 8)}`,
        createdAt: now,
      });
    }
    session.updatedAt = now;
    return session;
  });
}
