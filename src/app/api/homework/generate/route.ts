import { NextResponse } from "next/server";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { generateRegularHomework } from "@/services/homeworkService";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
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
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not generate homework" },
      { status: 400 }
    );
  }
}
