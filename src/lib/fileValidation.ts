/**
 * Validates uploaded files via actual binary magic bytes (not just filename/MIME header),
 * blocking spoofed SVG/HTML/executable payloads from entering Storage or AI routes.
 */

export type AllowedUploadKind = "pdf" | "image";

const MAGIC_SIGNATURES: Array<{
  kind: AllowedUploadKind;
  mime: string;
  ext: string;
  match: (buf: Buffer) => boolean;
}> = [
  {
    kind: "pdf",
    mime: "application/pdf",
    ext: ".pdf",
    // Per PDF spec, %PDF- header may appear after leading bytes/BOM within the first 1024 bytes
    match: (b) => b.length >= 5 && b.subarray(0, 1024).includes("%PDF-"),
  },
  {
    kind: "image",
    mime: "image/jpeg",
    ext: ".jpg",
    match: (b) =>
      b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    kind: "image",
    mime: "image/png",
    ext: ".png",
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    kind: "image",
    mime: "image/webp",
    ext: ".webp",
    match: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString("ascii") === "RIFF" &&
      b.subarray(8, 12).toString("ascii") === "WEBP",
  },
  {
    kind: "image",
    mime: "image/gif",
    ext: ".gif",
    match: (b) =>
      b.length >= 6 &&
      (b.subarray(0, 6).toString("ascii") === "GIF87a" ||
        b.subarray(0, 6).toString("ascii") === "GIF89a"),
  },
];

export function detectVerifiedUploadType(
  buffer: Buffer,
  allowedKinds: AllowedUploadKind[]
): { kind: AllowedUploadKind; mime: string; ext: string } | null {
  for (const sig of MAGIC_SIGNATURES) {
    if (allowedKinds.includes(sig.kind) && sig.match(buffer)) {
      return { kind: sig.kind, mime: sig.mime, ext: sig.ext };
    }
  }
  return null;
}
