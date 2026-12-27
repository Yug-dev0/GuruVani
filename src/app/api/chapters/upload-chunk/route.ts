import { NextResponse } from "next/server";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { decryptSecret } from "@/lib/cryptoVault";

export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  const user = auth.user;

  try {
    const token = request.headers.get("x-upload-token")?.trim();
    const offsetRaw = request.headers.get("x-upload-offset");
    const isLast = request.headers.get("x-upload-last") === "true";
    const offset = Number(offsetRaw ?? "0");

    if (!token || !Number.isFinite(offset) || offset < 0) {
      return NextResponse.json(
        { error: "Missing or invalid upload chunk metadata." },
        { status: 400 }
      );
    }

    const rawPayload = decryptSecret(token);
    if (!rawPayload) {
      return NextResponse.json(
        { error: "Invalid or expired upload session token." },
        { status: 400 }
      );
    }

    const parsed = JSON.parse(rawPayload) as {
      u?: string;
      url?: string;
      exp?: number;
    };
    if (
      parsed.u !== user.id ||
      !parsed.url ||
      !parsed.exp ||
      parsed.exp < Date.now()
    ) {
      return NextResponse.json(
        { error: "Upload session expired. Please restart the upload." },
        { status: 403 }
      );
    }

    const arrayBuffer = await request.arrayBuffer();
    const chunk = Buffer.from(arrayBuffer);
    if (chunk.length === 0) {
      return NextResponse.json(
        { error: "Empty upload chunk." },
        { status: 400 }
      );
    }
    if (chunk.length > 3.5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Upload chunk exceeds 3.5 MB limit." },
        { status: 413 }
      );
    }

    const upRes = await fetch(parsed.url, {
      method: "POST",
      headers: {
        "Content-Length": String(chunk.length),
        "X-Goog-Upload-Offset": String(offset),
        "X-Goog-Upload-Command": isLast ? "upload, finalize" : "upload",
      },
      body: new Uint8Array(chunk),
      signal: AbortSignal.timeout(45_000),
    });

    if (!upRes.ok) {
      const errText = await upRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: `Upstream file upload failed (HTTP ${upRes.status}): ${errText.slice(0, 160)}`,
        },
        { status: 502 }
      );
    }

    if (!isLast) {
      return NextResponse.json({ done: false });
    }

    const upData = (await upRes.json()) as {
      file?: { uri?: string; name?: string };
    };
    const fileUri = upData.file?.uri;
    if (!fileUri) {
      return NextResponse.json(
        { error: "Gemini Files API did not return a file URI." },
        { status: 502 }
      );
    }

    return NextResponse.json({ done: true, fileUri });
  } catch (err) {
    return apiErrorResponse(err, "Failed to forward upload chunk.", 500);
  }
}
