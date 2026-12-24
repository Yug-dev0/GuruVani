import { NextResponse } from "next/server";
import { TeachingLanguage } from "@/domain/types";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { listChaptersByUser } from "@/repositories/chapterRepository";
import { processUploadedChapter } from "@/services/chapterService";

export const maxDuration = 60;

export async function GET() {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "ai", 25, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSeconds}s before uploading another chapter.` },
      { status: 429 }
    );
  }
  const chapters = await listChaptersByUser(user.id);
  return NextResponse.json({ chapters });
}

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "ai", 25, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSeconds}s before uploading another chapter.` },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const titleHint = String(formData.get("title") ?? "").trim();
    const langRaw = String(formData.get("language") ?? user.preferredLanguage);
    const preferredLanguage: TeachingLanguage = langRaw === "hi" ? "hi" : "en";
    const splitModeRaw = String(formData.get("splitMode") ?? "single");
    const splitMode = splitModeRaw === "textbook" ? "textbook" : "single";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a chapter photo or PDF file." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0) {
      return NextResponse.json(
        { error: "Uploaded file is empty." },
        { status: 400 }
      );
    }
    if (buffer.length > 100 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds 100MB limit." },
        { status: 400 }
      );
    }

    const result = await processUploadedChapter({
      user,
      fileName: file.name || "chapter-upload",
      mimeType: file.type || "",
      buffer,
      titleHint,
      preferredLanguage,
      splitMode,
    });

    return NextResponse.json(
      { chapter: result.chapter, chapters: result.chapters },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process chapter" },
      { status: 400 }
    );
  }
}
