import { NextResponse } from "next/server";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { encryptSecret, isUserRateLimited } from "@/lib/cryptoVault";
import { startGeminiResumableUpload } from "@/services/aiService";

export const maxDuration = 30;

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  const user = auth.user;

  const rl = isUserRateLimited(user.id, "ai", 25, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSeconds}s before uploading another file.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as {
      fileName?: string;
      fileSize?: number;
      mimeType?: string;
    };

    const fileName = (body.fileName || "chapter.pdf").trim().slice(0, 180);
    const fileSize = Number(body.fileSize || 0);
    const mimeType = body.mimeType === "application/pdf" ? "application/pdf" : "";

    if (!mimeType || !Number.isFinite(fileSize) || fileSize <= 0) {
      return NextResponse.json(
        { error: "A valid non-empty PDF file is required for chunked upload." },
        { status: 400 }
      );
    }
    if (fileSize > 100 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds the 100 MB maximum PDF limit." },
        { status: 400 }
      );
    }

    const uploadUrl = await startGeminiResumableUpload({
      user,
      fileSize,
      displayName: fileName,
      mimeType,
    });

    const uploadToken = encryptSecret(
      JSON.stringify({
        u: user.id,
        url: uploadUrl,
        exp: Date.now() + 15 * 60_000,
      })
    );

    return NextResponse.json({ uploadToken });
  } catch (err) {
    return apiErrorResponse(
      err,
      "Could not start large PDF upload session.",
      400
    );
  }
}
