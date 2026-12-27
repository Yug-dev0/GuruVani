/**
 * Multi-key AI provider pool & round-robin rotator with 429 cooldown tracking.
 * Supports 1+ primary Gemini keys paired with any number of Groq (gsk_...)
 * or xAI Grok (xai-...) fallback keys.
 */

export interface AiKeyPools {
  geminiKeys: string[];
  groqKeys: string[];
  xaiKeys: string[];
  openrouterKeys: string[];
  openaiKeys: string[];
}

const keyCooldownUntil = new Map<string, number>();
const roundRobinCursor = new Map<string, number>();

function splitKeys(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((k) => k.trim())
    .filter((k) => k.length >= 8);
}

function dedupe(items: string[]): string[] {
  return Array.from(new Set(items));
}

export function getServerAiKeyPools(): AiKeyPools {
  const mixed = splitKeys(process.env.AI_FALLBACK_KEYS);

  const geminiKeys = dedupe([
    ...splitKeys(process.env.GEMINI_API_KEYS),
    ...splitKeys(process.env.GEMINI_API_KEY),
    ...mixed.filter((k) => k.startsWith("AIza") || k.startsWith("AQ.")),
  ]);

  const groqKeys = dedupe([
    ...splitKeys(process.env.GROQ_API_KEYS),
    ...splitKeys(process.env.GROQ_API_KEY),
    ...mixed.filter((k) => k.startsWith("gsk_")),
  ]);

  const xaiKeys = dedupe([
    ...splitKeys(process.env.XAI_API_KEYS),
    ...splitKeys(process.env.XAI_API_KEY),
    ...mixed.filter((k) => k.startsWith("xai-")),
  ]);

  const openrouterKeys = dedupe([
    ...splitKeys(process.env.OPENROUTER_API_KEYS),
    ...splitKeys(process.env.OPENROUTER_API_KEY),
    ...mixed.filter((k) => k.startsWith("sk-or-")),
  ]);

  const openaiKeys = dedupe([
    ...splitKeys(process.env.OPENAI_API_KEYS),
    ...splitKeys(process.env.OPENAI_API_KEY),
  ]);

  return { geminiKeys, groqKeys, xaiKeys, openrouterKeys, openaiKeys };
}

/**
 * Returns keys ordered by round-robin cursor, putting healthy keys first and
 * cooling-down keys last so traffic distributes evenly across large pools.
 */
export function selectRotatedKeys(poolName: string, keys: string[]): string[] {
  if (keys.length === 0) return [];
  const now = Date.now();
  const startIdx = (roundRobinCursor.get(poolName) ?? 0) % keys.length;
  roundRobinCursor.set(poolName, (startIdx + 1) % keys.length);

  const rotated: string[] = [];
  for (let i = 0; i < keys.length; i++) {
    rotated.push(keys[(startIdx + i) % keys.length]);
  }

  // Skip keys currently in 429/401/403 cooldown so we fail over immediately
  // to healthy keys or the next provider pool without wasting timeout budget.
  return rotated.filter((k) => (keyCooldownUntil.get(k) ?? 0) <= now);
}

export function markKeyCooldownIfRateLimited(
  apiKey: string,
  err: unknown,
  cooldownMs = 60_000
): void {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    /\b(401|402|403|429|503|quota|rate.?limit|resource_exhausted|exceeded|tokens per day|requests per day|invalid_api_key)\b/i.test(
      msg
    )
  ) {
    const isLongQuota =
      /\b(401|402|403|tokens per day|requests per day|daily|invalid_api_key)\b/i.test(
        msg
      );
    keyCooldownUntil.set(
      apiKey,
      Date.now() + (isLongQuota ? Math.max(cooldownMs, 300_000) : cooldownMs)
    );
  }
}
