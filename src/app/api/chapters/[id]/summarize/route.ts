import { NextResponse } from "next/server";
import { TeachingLanguage } from "@/domain/types";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { ensureChapterSummaryInLanguage } from "@/services/chapterService";

export const maxDuration = 60;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  const user = auth.user;

  const rl = isUserRateLimited(user.id, "ai", 25, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const { id } = await params;
    const body = (await request.json()) as {
      language?: TeachingLanguage;
      forceRegenerate?: boolean;
    };
    const language: TeachingLanguage = body.language === "hi" ? "hi" : "en";
    const chapter = await ensureChapterSummaryInLanguage({
      user,
      chapterId: id,
      language,
      forceRegenerate: Boolean(body.forceRegenerate),
    });
    return NextResponse.json({ chapter });
  } catch (err) {
    return apiErrorResponse(err, "Failed to summarize chapter", 400);
  }
}
