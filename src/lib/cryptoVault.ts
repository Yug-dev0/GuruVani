import crypto from "crypto";
import { deriveLegacyVaultKey, deriveVaultKey } from "./sessionToken";

export function encryptSecret(plain: string): string {
  if (!plain) return "";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", deriveVaultKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `enc:v2:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(stored: string | undefined): string | undefined {
  if (!stored) return undefined;
  if (!stored.startsWith("enc:v1:") && !stored.startsWith("enc:v2:")) {
    return stored;
  }

  const parts = stored.split(":");
  if (parts.length !== 5) return undefined;

  const isV2 = stored.startsWith("enc:v2:");
  const keysToTry = isV2 ? [deriveVaultKey()] : [deriveLegacyVaultKey(), deriveVaultKey()];

  for (const key of keysToTry) {
    try {
      const iv = Buffer.from(parts[2], "hex");
      const tag = Buffer.from(parts[3], "hex");
      const ciphertext = Buffer.from(parts[4], "hex");
      const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
      decipher.setAuthTag(tag);
      return Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
      ]).toString("utf8");
    } catch {
      // Try fallback key if migrating from v1
    }
  }
  return undefined;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  key: string,
  maxAttempts = 10,
  windowMs = 15 * 60_000
): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  // Prune expired buckets opportunistically to prevent unbounded memory growth
  if (rateBuckets.size > 2000) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }

  const rec = rateBuckets.get(key);
  if (!rec || rec.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (rec.count >= maxAttempts) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
    };
  }
  rec.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  return checkRateLimit(key, 10, 15 * 60_000);
}

export function clearLoginRateLimit(key: string): void {
  rateBuckets.delete(key);
}

export function extractClientIp(request: Request): string {
  const vercelIp = request.headers.get("x-vercel-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate =
    vercelIp?.split(",")[0]?.trim() ||
    realIp?.trim() ||
    forwarded?.split(",")[0]?.trim() ||
    "local";
  return candidate.slice(0, 64);
}

/**
 * Per-user sliding rate limit for AI & TTS endpoints so public visitors
 * share server Gemini/TTS capacity fairly without quota abuse.
 */
export function isUserRateLimited(
  userId: string,
  scope: string,
  maxRequests = 30,
  windowMs = 60_000
): { limited: boolean; retryAfterSeconds: number } {
  const res = checkRateLimit(`u:${scope}:${userId}`, maxRequests, windowMs);
  return {
    limited: !res.allowed,
    retryAfterSeconds: res.retryAfterSeconds,
  };
}
