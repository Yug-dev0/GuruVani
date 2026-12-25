import { NextResponse } from "next/server";
import { TeachingLanguage } from "@/domain/types";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { listVoiceSessions } from "@/repositories/voiceRepository";
import { sendVerbalTutorMessage } from "@/services/tutorService";

export const maxDuration = 60;

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const sessions = await listVoiceSessions(auth.user.id);
    return NextResponse.json({ sessions });
  } catch (err) {
    return apiErrorResponse(err, "Could not load conversation history.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  const user = auth.user;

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
    return apiErrorResponse(err, "Tutor conversation failed", 400);
  }
}
