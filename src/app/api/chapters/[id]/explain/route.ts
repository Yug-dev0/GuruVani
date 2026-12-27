import { NextResponse } from "next/server";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { reanalyzeChapterFullExplanation } from "@/services/chapterService";

export const maxDuration = 120;

export async function POST(
  _request: Request,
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
    const chapter = await reanalyzeChapterFullExplanation({
      user,
      chapterId: id,
    });
    return NextResponse.json({ chapter });
  } catch (err) {
    return apiErrorResponse(err, "Could not generate deep explanation", 400);
  }
}
