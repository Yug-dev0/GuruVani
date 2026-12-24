import { NextResponse } from "next/server";
import { TeachingLanguage, TestMode } from "@/domain/types";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { generateChapterTest } from "@/services/testService";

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
    const body = (await request.json()) as {
      chapterId?: string;
      language?: TeachingLanguage;
      mode?: TestMode;
      questionCount?: number;
    };
    const language: TeachingLanguage =
      body.language === "hi"
        ? "hi"
        : body.language === "en"
        ? "en"
        : user.preferredLanguage;
    const mode: TestMode =
      body.mode === "written_paper" || body.mode === "oral_duolingo"
        ? body.mode
        : "mcq";

    const test = await generateChapterTest({
      user,
      chapterId: body.chapterId,
      language,
      mode,
      questionCount: body.questionCount,
    });
    return NextResponse.json({ test }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not generate test" },
      { status: 400 }
    );
  }
}
