import { NextResponse } from "next/server";
import { TeachingLanguage } from "@/domain/types";
import { isUserRateLimited } from "@/lib/cryptoVault";
import { detectVerifiedUploadType } from "@/lib/fileValidation";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { submitHomeworkPhotoAndCheck } from "@/services/homeworkService";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const rl = isUserRateLimited(user.id, "ai", 20, 60_000);
  if (rl.limited) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const homeworkId = String(formData.get("homeworkId") ?? "").trim();
    const studentNotes = String(formData.get("notes") ?? "").trim();
    const langRaw = String(formData.get("language") ?? user.preferredLanguage);
    const language: TeachingLanguage = langRaw === "hi" ? "hi" : "en";
    const file = formData.get("photo");

    if (!homeworkId) {
      return NextResponse.json(
        { error: "homeworkId is required" },
        { status: 400 }
      );
    }

    let photoBuffer: Buffer | undefined;
    let photoFileName: string | undefined;
    let photoMimeType: string | undefined;

    if (file instanceof File && file.size > 0) {
      photoBuffer = Buffer.from(await file.arrayBuffer());
      const verified = detectVerifiedUploadType(photoBuffer, ["image", "pdf"]);
      if (!verified) {
        return NextResponse.json(
          { error: "Invalid file contents. Upload a real JPG, PNG, WebP, or PDF." },
          { status: 400 }
        );
      }
      photoFileName = `homework${verified.ext}`;
      photoMimeType = verified.mime;
    } else if (!studentNotes) {
      return NextResponse.json(
        { error: "Please capture or upload a homework photo (or add written notes)." },
        { status: 400 }
      );
    }

    const updated = await submitHomeworkPhotoAndCheck({
      user,
      homeworkId,
      photoBuffer,
      photoFileName,
      photoMimeType,
      studentNotes,
      language,
    });

    return NextResponse.json({ homework: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Homework cross-check failed" },
      { status: 400 }
    );
  }
}
