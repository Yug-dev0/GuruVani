import { NextResponse } from "next/server";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { generateRegularHomework } from "@/services/homeworkService";

export const maxDuration = 60;

export async function POST(request: Request) {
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
    const body = (await request.json()) as { chapterId?: string };
    const assignment = await generateRegularHomework({
      user,
      chapterId: body.chapterId,
    });
    return NextResponse.json({ homework: assignment }, { status: 201 });
  } catch (err) {
    return apiErrorResponse(err, "Could not generate homework", 400);
  }
}
