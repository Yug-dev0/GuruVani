import { NextResponse } from "next/server";
import { TeachingLanguage } from "@/domain/types";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { listVoiceSessions } from "@/repositories/voiceRepository";
import { sendVerbalTutorMessage } from "@/services/tutorService";

export const maxDuration = 60;

export async function GET() {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sessions = await listVoiceSessions(user.id);
  return NextResponse.json({ sessions });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "ai", 35, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Slow down slightly—try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      message?: string;
      chapterId?: string;
      language?: TeachingLanguage;
    };
    const language: TeachingLanguage =
      body.language === "hi" ? "hi" : body.language === "en" ? "en" : user.preferredLanguage;

    const session = await sendVerbalTutorMessage({
      user,
      message: body.message ?? "",
      chapterId: body.chapterId,
      language,
    });
    return NextResponse.json({ session });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Tutor conversation failed" },
      { status: 400 }
    );
  }
}
