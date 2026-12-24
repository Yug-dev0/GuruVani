import path from "path";
import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/services/authService";
import { readUploadedFileBuffer } from "@/repositories/db";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".pdf": "application/pdf",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const user = await getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { path: segments } = await params;
  const safeUserFolder = user.id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (segments[0] !== safeUserFolder) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await readUploadedFileBuffer(segments);
  if (!data) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const ext = path.extname(segments[segments.length - 1] || "").toLowerCase();
  const contentType = MIME_BY_EXT[ext] || "application/octet-stream";

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
