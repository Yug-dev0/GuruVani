import { NextResponse } from "next/server";
import { TeachingLanguage } from "@/domain/types";
import { apiErrorResponse, requireAuthenticatedUser } from "@/lib/apiAuth";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { listChaptersByUser } from "@/repositories/chapterRepository";
import { processUploadedChapter } from "@/services/chapterService";

export const maxDuration = 120;

export async function GET() {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  try {
    const chapters = await listChaptersByUser(auth.user.id);
    return NextResponse.json({ chapters });
  } catch (err) {
    return apiErrorResponse(err, "Failed to load chapters.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAuthenticatedUser();
  if (auth.response) return auth.response;
  const user = auth.user;
  const rl = isUserRateLimited(user.id, "ai", 25, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSeconds}s before uploading another chapter.` },
      { status: 429 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      const body = (await request.json()) as {
        fileUri?: string;
        fileName?: string;
        mimeType?: string;
        title?: string;
        language?: string;
        splitMode?: string;
      };

      const fileUri = (body.fileUri || "").trim();
      if (!fileUri || !fileUri.startsWith("https://generativelanguage.googleapis.com/")) {
        return NextResponse.json(
          { error: "Valid Gemini fileUri is required for large PDF processing." },
          { status: 400 }
        );
      }

      const preferredLanguage: TeachingLanguage =
        body.language === "hi" ? "hi" : body.language === "en" ? "en" : user.preferredLanguage;
      const splitMode = body.splitMode === "textbook" ? "textbook" : "single";

      const result = await processUploadedChapter({
        user,
        fileName: (body.fileName || "chapter.pdf").trim(),
        mimeType: body.mimeType || "application/pdf",
        pdfFileUri: fileUri,
        titleHint: (body.title || "").trim(),
        preferredLanguage,
        splitMode,
      });

      return NextResponse.json(
        { chapter: result.chapter, chapters: result.chapters },
        { status: 201 }
      );
    }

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
    return apiErrorResponse(err, "Failed to process chapter", 400);
  }
}
