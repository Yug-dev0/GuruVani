import crypto from "crypto";

export const SESSION_COOKIE_NAME = "guruvani_session";

/**
 * Resolves a domain-separated HMAC signing secret.
 * On deployed Vercel production, requires SESSION_SECRET (or VERCEL OIDC/secret)
 * and fails closed if missing so no default literal key is ever trusted.
 */
function getSigningKey(purpose: string): Buffer | null {
  const configured = process.env.SESSION_SECRET?.trim();
  const devSeed =
    process.env.VERCEL_ENV === "production"
      ? undefined
      : configured ||
        process.env.GEMINI_API_KEY?.trim() ||
        "guruvani-local-dev-only-secret-change-in-prod";

  const baseSecret = configured || devSeed;
  if (!baseSecret) {
    return null;
  }

  return crypto
    .createHmac("sha256", baseSecret)
    .update(`guruvani:${purpose}:v2`)
    .digest();
}

export function signSessionToken(sessionId: string): string {
  const key = getSigningKey("session-cookie");
  if (!key) {
    throw new Error(
      "SESSION_SECRET environment variable must be set in production."
    );
  }
  const signature = crypto
    .createHmac("sha256", key)
    .update(sessionId)
    .digest("hex");
  return `${sessionId}.${signature}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return null;

  const sessionId = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!sessionId || !sig || sig.length !== 64) return null;

  const key = getSigningKey("session-cookie");
  if (!key) return null;

  const expected = crypto
    .createHmac("sha256", key)
    .update(sessionId)
    .digest("hex");

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;

  // Backward safety check for valid session ID prefix
  if (!sessionId.startsWith("sess-") && !sessionId.startsWith("seed-")) {
    return null;
  }
  return sessionId;
}

export function deriveVaultKey(): Buffer {
  const configured =
    process.env.VAULT_ENCRYPTION_KEY?.trim() ||
    process.env.SESSION_SECRET?.trim();
  const baseSecret =
    configured ||
    (process.env.VERCEL_ENV === "production"
      ? ""
      : process.env.GEMINI_API_KEY?.trim() ||
        "guruvani-local-aes-vault-key-v1");

  if (!baseSecret) {
    throw new Error(
      "SESSION_SECRET or VAULT_ENCRYPTION_KEY must be set in production."
    );
  }

  return crypto
    .createHmac("sha256", baseSecret)
    .update("guruvani:vault-encryption:v2")
    .digest();
}

export function deriveLegacyVaultKey(): Buffer {
  const secret =
    process.env.SESSION_SECRET ||
    process.env.GEMINI_API_KEY ||
    "guruvani-local-aes-vault-key-v1";
  return crypto.createHash("sha256").update(secret).digest();
}
