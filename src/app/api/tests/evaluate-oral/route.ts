import { NextResponse } from "next/server";
import { TeachingLanguage } from "@/domain/types";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { evaluateOralStep } from "@/services/testService";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "ai", 35, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      testId?: string;
      questionId?: string;
      transcript?: string;
      language?: TeachingLanguage;
    };
    if (!body.testId || !body.questionId || !body.transcript?.trim()) {
      return NextResponse.json(
        { error: "testId, questionId, and spoken transcript are required." },
        { status: 400 }
      );
    }

    const language: TeachingLanguage =
      body.language === "hi" ? "hi" : body.language === "en" ? "en" : user.preferredLanguage;

    const result = await evaluateOralStep({
      user,
      testId: body.testId,
      questionId: body.questionId,
      transcript: body.transcript.trim(),
      language,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not evaluate oral response" },
      { status: 400 }
    );
  }
}
