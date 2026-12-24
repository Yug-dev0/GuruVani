import { NextResponse } from "next/server";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { transcribeAudioWithAi } from "@/services/aiService";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "ai", 35, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Voice rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const audioField = formData.get("audio");
    const micLang =
      formData.get("micLang") === "en-IN" ? "en-IN" : ("hi-IN" as const);
    const contextHint =
      typeof formData.get("contextHint") === "string"
        ? (formData.get("contextHint") as string).slice(0, 400)
        : undefined;
    const browserTranscript =
      typeof formData.get("browserTranscript") === "string"
        ? (formData.get("browserTranscript") as string).trim()
        : "";

    if (!(audioField instanceof Blob) || audioField.size === 0) {
      if (browserTranscript) {
        return NextResponse.json({
          transcript: browserTranscript,
          engine: "browser-speech-fallback",
        });
      }
      return NextResponse.json(
        { error: "No voice audio was captured." },
        { status: 400 }
      );
    }

    if (audioField.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Recording is too long. Please keep each turn under 2 minutes." },
        { status: 413 }
      );
    }

    const arrayBuf = await audioField.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const mimeType = audioField.type || "audio/webm";

    const result = await transcribeAudioWithAi({
      user,
      audioBuffer: buffer,
      mimeType,
      micLang,
      contextHint,
    });

    if (result.transcript) {
      return NextResponse.json(result);
    }

    if (browserTranscript) {
      return NextResponse.json({
        transcript: browserTranscript,
        engine: "browser-speech-fallback",
      });
    }

    return NextResponse.json({
      transcript: "",
      engine: result.engine,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not process voice recording.",
      },
      { status: 500 }
    );
  }
}
