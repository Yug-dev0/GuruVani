import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { submitTestAnswers } from "@/services/testService";

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      testId?: string;
      answers?: Record<string, string>;
    };
    if (!body.testId) {
      return NextResponse.json({ error: "testId is required" }, { status: 400 });
    }
    const test = await submitTestAnswers({
      userId: user.id,
      testId: body.testId,
      answers: body.answers ?? {},
    });
    return NextResponse.json({ test });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit test" },
      { status: 400 }
    );
  }
}
