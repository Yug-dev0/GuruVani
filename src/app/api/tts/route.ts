import crypto from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { NextResponse } from "next/server";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";

const TTS_CACHE_DIR =
  process.env.VERCEL === "1"
    ? path.join(os.tmpdir(), "guruvani-tts-cache")
    : path.join(process.cwd(), "data", "tts-cache");

const EDGE_VOICE_MAP: Record<string, string> = {
  swara: "hi-IN-SwaraNeural",
  madhur: "hi-IN-MadhurNeural",
  neerja: "en-IN-NeerjaNeural",
  prabhat: "en-IN-PrabhatNeural",
};

function sanitizeTextForCalmSpeech(text: string): string {
  return text
    .replace(/॥/g, "। ")
    .replace(/\n+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

async function synthesizeWithEdgeNeural(
  text: string,
  voiceShortName: string,
  style: "sanskrit" | "hindi" | "english"
): Promise<Buffer> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 8000,
    synthesisTimeoutMs: 20000,
  });
  try {
    await tts.setMetadata(
      voiceShortName,
      OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3
    );
    const prosody =
      style === "sanskrit"
        ? { rate: "-12%", pitch: "-3Hz", volume: "-5%" }
        : { rate: "-12%", pitch: "-3Hz", volume: "-5%" };

    const { audioStream } = tts.toStream(
      sanitizeTextForCalmSpeech(text),
      prosody
    );

    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const buf = Buffer.concat(chunks);
    if (buf.length < 100) {
      throw new Error("Empty Edge Neural audio stream");
    }
    return buf;
  } finally {
    tts.close();
  }
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "tts", 60, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Audio rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      text?: string;
      voiceName?: string;
      style?: "sanskrit" | "hindi" | "english";
    };

    const rawText = (body.text || "").trim().slice(0, 2200);
    if (!rawText) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const style = body.style ?? "hindi";
    const defaultVoiceKey = style === "english" ? "neerja" : "swara";
    const voiceShortName =
      EDGE_VOICE_MAP[body.voiceName || ""] || EDGE_VOICE_MAP[defaultVoiceKey];

    await fs.mkdir(TTS_CACHE_DIR, { recursive: true });
    const cacheKey = crypto
      .createHash("sha256")
      .update(`edge:v2:${voiceShortName}:${style}:${rawText}`)
      .digest("hex");
    const cachePath = path.join(TTS_CACHE_DIR, `${cacheKey}.mp3`);

    try {
      const cached = await fs.readFile(cachePath);
      return new NextResponse(new Uint8Array(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Cache-Control": "private, max-age=86400",
        },
      });
    } catch {
      // Cache miss — generate fresh neural MP3
    }

    const mp3Buf = await synthesizeWithEdgeNeural(
      rawText,
      voiceShortName,
      style
    );

    await fs.writeFile(cachePath, mp3Buf).catch(() => undefined);

    return new NextResponse(new Uint8Array(mp3Buf), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Neural TTS failed" },
      { status: 502 }
    );
  }
}
