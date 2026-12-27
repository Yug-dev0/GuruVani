"use client";

export interface ParsedApiResponse<T> {
  ok: boolean;
  status: number;
  data: T | null;
  errorMessage?: string;
}

/**
 * Safely parses JSON from fetch responses, returning clear messages for non-JSON
 * gateway errors such as Vercel 413 (payload too large) or 504 (timeout).
 */
export async function safeReadJsonResponse<T>(
  res: Response
): Promise<ParsedApiResponse<T>> {
  const raw = await res.text();
  let data: T | null = null;
  if (raw) {
    try {
      data = JSON.parse(raw) as T;
    } catch {
      data = null;
    }
  }

  if (res.ok && data !== null) {
    return { ok: true, status: res.status, data };
  }

  const errField =
    data && typeof data === "object" && "error" in data
      ? String((data as { error?: unknown }).error || "").trim()
      : "";

  if (errField) {
    return { ok: false, status: res.status, data, errorMessage: errField };
  }

  if (res.status === 413) {
    return {
      ok: false,
      status: res.status,
      data,
      errorMessage:
        "File is larger than the direct upload limit (4.5 MB). Please use a smaller file or retry so chunked upload can handle it.",
    };
  }
  if (res.status === 504 || res.status === 502) {
    return {
      ok: false,
      status: res.status,
      data,
      errorMessage:
        "The server took too long to process this file (timeout). Try uploading a single chapter or fewer pages at a time.",
    };
  }
  if (res.status === 401) {
    return {
      ok: false,
      status: res.status,
      data,
      errorMessage: "Your session has expired. Please sign in again.",
    };
  }

  return {
    ok: false,
    status: res.status,
    data,
    errorMessage:
      raw && raw.length < 240 && !raw.trim().startsWith("<")
        ? raw.trim()
        : `Request failed (HTTP ${res.status}).`,
  };
}

/**
 * Resizes and compresses large camera/phone images in the browser so they stay
 * fast, under Vercel's 4.5 MB serverless cap, and within Firestore's 700 KB fallback.
 */
export async function prepareImageForUpload(
  file: File,
  maxDimension = 1800,
  targetMaxBytes = 650 * 1024
): Promise<File> {
  if (
    typeof window === "undefined" ||
    !file.type.startsWith("image/") ||
    file.type === "image/gif" ||
    file.size <= targetMaxBytes
  ) {
    return file;
  }

  try {
    const bitmapUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = bitmapUrl;
      });

      const scale = Math.min(
        1,
        maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
      );
      const width = Math.max(1, Math.round((img.naturalWidth || 1280) * scale));
      const height = Math.max(
        1,
        Math.round((img.naturalHeight || 960) * scale)
      );

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;

      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.85;
      let blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality)
      );

      while (blob && blob.size > targetMaxBytes && quality > 0.5) {
        quality -= 0.12;
        blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality)
        );
      }

      if (!blob || blob.size >= file.size) {
        return file;
      }

      const baseName = file.name.replace(/\.[^.]+$/, "") || "upload";
      return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
    } finally {
      URL.revokeObjectURL(bitmapUrl);
    }
  } catch {
    return file;
  }
}

const PDF_CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB (exact multiple of 256 KB for Google resumable uploads)

/**
 * Uploads PDFs larger than Vercel's 4.5 MB request cap in 2 MB chunks via
 * our authenticated server proxy to the Gemini Files resumable API.
 */
export async function uploadLargePdfViaChunks(
  file: File,
  onProgress?: (percent: number) => void
): Promise<{ fileUri: string; mimeType: string }> {
  const startRes = await fetch("/api/chapters/upload-session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: file.name || "chapter.pdf",
      fileSize: file.size,
      mimeType: "application/pdf",
    }),
  });
  const startParsed = await safeReadJsonResponse<{
    uploadToken?: string;
    error?: string;
  }>(startRes);
  if (!startParsed.ok || !startParsed.data?.uploadToken) {
    throw new Error(
      startParsed.errorMessage || "Could not initialize large PDF upload."
    );
  }

  let token = startParsed.data.uploadToken;
  let offset = 0;
  const total = file.size;

  while (offset < total) {
    const end = Math.min(total, offset + PDF_CHUNK_SIZE);
    const slice = file.slice(offset, end);
    const isLast = end >= total;

    const chunkRes = await fetch("/api/chapters/upload-chunk", {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "x-upload-token": token,
        "x-upload-offset": String(offset),
        "x-upload-last": isLast ? "true" : "false",
      },
      body: slice,
    });

    const chunkParsed = await safeReadJsonResponse<{
      done?: boolean;
      fileUri?: string;
      nextToken?: string;
      error?: string;
    }>(chunkRes);

    if (!chunkParsed.ok) {
      throw new Error(
        chunkParsed.errorMessage || "Failed while uploading PDF chunk."
      );
    }
    if (chunkParsed.data?.nextToken) {
      token = chunkParsed.data.nextToken;
    }

    offset = end;
    onProgress?.(Math.min(100, Math.round((offset / total) * 100)));

    if (isLast) {
      if (!chunkParsed.data?.fileUri) {
        throw new Error("Large PDF upload finished without a file URI.");
      }
      return {
        fileUri: chunkParsed.data.fileUri,
        mimeType: "application/pdf",
      };
    }
  }

  throw new Error("PDF upload did not complete.");
}
