import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { BHAGAVAD_GITA_LESSONS, GitaParagraph } from "@/domain/gitaLessons";
import { stripOrphanDevanagariMarks } from "@/lib/devanagariClean";
import {
  getFirestoreDb,
  isFirebaseConfigured,
  stripUndefined,
} from "@/lib/firebaseAdmin";
import {
  ensurePostgresSchema,
  getPostgresPool,
  isPostgresConfigured,
} from "@/lib/postgresDb";

const DATA_DIR = path.join(process.cwd(), "data");
const GITA_CACHE_PATH = path.join(DATA_DIR, "gita-cache.json");

type GitaCacheSchema = Record<string, GitaParagraph[]>;

let gitaWriteQueue: Promise<unknown> = Promise.resolve();
let gitaMemoryCache: { data: GitaCacheSchema; expiresAt: number } | null = null;
const GITA_CACHE_TTL_MS = 10 * 60_000;

/**
 * Extracts numeric verse order from id ("bg-2-47") or verseRef ("श्लोक २.४७" / "1.12").
 */
export function extractGitaVerseNumber(para: Pick<GitaParagraph, "id" | "verseRef">): number {
  const idMatch = para.id.match(/^bg-\d+-(\d+)/);
  if (idMatch) return Number(idMatch[1]);

  // Normalize Devanagari digits 0-9 (०-९) before parsing decimal
  const normalizedRef = para.verseRef.replace(/[०-९]/g, (d) =>
    String(d.charCodeAt(0) - 0x0966)
  );
  const dotMatch = normalizedRef.match(/\d+\.(\d+)/);
  if (dotMatch) return Number(dotMatch[1]);
  const anyNum = normalizedRef.match(/(\d+)/);
  return anyNum ? Number(anyNum[1]) : 9999;
}

export function mergeAndSortGitaVerses(
  adhyayaNumber: number,
  lists: GitaParagraph[][]
): GitaParagraph[] {
  const byVerse = new Map<number, GitaParagraph>();

  for (const list of lists) {
    for (const raw of list) {
      const vNum = extractGitaVerseNumber(raw);
      const cleaned: GitaParagraph = {
        id: `bg-${adhyayaNumber}-${vNum}`,
        verseRef: raw.verseRef || `श्लोक ${adhyayaNumber}.${vNum}`,
        sanskritDevanagari: stripOrphanDevanagariMarks(raw.sanskritDevanagari),
        transliteration: (raw.transliteration || "").trim(),
        wordMeaningsHi: stripOrphanDevanagariMarks(raw.wordMeaningsHi),
        hindiExplanation: stripOrphanDevanagariMarks(raw.hindiExplanation),
        englishTranslation: (raw.englishTranslation || "").trim(),
      };
      // Prefer richer entry if already present
      const existing = byVerse.get(vNum);
      if (
        !existing ||
        (cleaned.sanskritDevanagari.length > 0 &&
          cleaned.hindiExplanation.length >= existing.hindiExplanation.length)
      ) {
        byVerse.set(vNum, cleaned);
      }
    }
  }

  return Array.from(byVerse.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, verse]) => verse);
}

async function readGitaCache(): Promise<GitaCacheSchema> {
  if (gitaMemoryCache && gitaMemoryCache.expiresAt > Date.now()) {
    return structuredClone(gitaMemoryCache.data);
  }

  if (isPostgresConfigured()) {
    await ensurePostgresSchema();
    const { rows } = await getPostgresPool().query<{
      adhyaya_number: number;
      verses: GitaParagraph[];
    }>(`SELECT adhyaya_number, verses FROM guruvani_gita`);
    const out: GitaCacheSchema = {};
    for (const row of rows) {
      if (row.adhyaya_number && Array.isArray(row.verses)) {
        out[String(row.adhyaya_number)] = row.verses;
      }
    }
    gitaMemoryCache = { data: structuredClone(out), expiresAt: Date.now() + GITA_CACHE_TTL_MS };
    return out;
  }

  if (isFirebaseConfigured()) {
    const snap = await getFirestoreDb().collection("guruvani_gita").get();
    const out: GitaCacheSchema = {};
    for (const doc of snap.docs) {
      const data = doc.data() as { adhyayaNumber?: number; verses?: GitaParagraph[] };
      if (data.adhyayaNumber && Array.isArray(data.verses)) {
        out[String(data.adhyayaNumber)] = data.verses;
      }
    }
    gitaMemoryCache = { data: structuredClone(out), expiresAt: Date.now() + GITA_CACHE_TTL_MS };
    return out;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(GITA_CACHE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as GitaCacheSchema;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function atomicWriteGitaCache(data: GitaCacheSchema): Promise<void> {
  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const batch = db.batch();
    for (const [k, verses] of Object.entries(data)) {
      const num = Number(k);
      if (!num) continue;
      batch.set(
        db.collection("guruvani_gita").doc(`adhyaya-${num}`),
        stripUndefined({ adhyayaNumber: num, verses })
      );
    }
    await batch.commit();
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${GITA_CACHE_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpPath, GITA_CACHE_PATH);
}

export async function getGitaAdhyayaVerses(
  adhyayaNumber: number
): Promise<GitaParagraph[]> {
  const seedChapter = BHAGAVAD_GITA_LESSONS.find(
    (c) => c.adhyayaNumber === adhyayaNumber
  );

  let cached: GitaParagraph[] = [];
  if (gitaMemoryCache && gitaMemoryCache.expiresAt > Date.now()) {
    cached = gitaMemoryCache.data[String(adhyayaNumber)] ?? [];
  } else if (isPostgresConfigured()) {
    await ensurePostgresSchema();
    const { rows } = await getPostgresPool().query<{ verses: GitaParagraph[] }>(
      `SELECT verses FROM guruvani_gita WHERE adhyaya_number = $1 LIMIT 1`,
      [adhyayaNumber]
    );
    cached = Array.isArray(rows[0]?.verses) ? rows[0].verses : [];
  } else if (isFirebaseConfigured()) {
    const doc = await getFirestoreDb()
      .collection("guruvani_gita")
      .doc(`adhyaya-${adhyayaNumber}`)
      .get();
    const data = doc.data() as { verses?: GitaParagraph[] } | undefined;
    cached = Array.isArray(data?.verses) ? data.verses : [];
  } else {
    const cache = await readGitaCache();
    cached = cache[String(adhyayaNumber)] ?? [];
  }

  return mergeAndSortGitaVerses(adhyayaNumber, [
    seedChapter?.paragraphs ?? [],
    cached,
  ]);
}

export async function getAllGitaVerseCounts(): Promise<Record<number, number>> {
  const cache = await readGitaCache();
  const counts: Record<number, number> = {};
  for (const ch of BHAGAVAD_GITA_LESSONS) {
    const merged = mergeAndSortGitaVerses(ch.adhyayaNumber, [
      ch.paragraphs,
      cache[String(ch.adhyayaNumber)] ?? [],
    ]);
    counts[ch.adhyayaNumber] = merged.length;
  }
  return counts;
}

export async function saveGitaAdhyayaVerses(
  adhyayaNumber: number,
  newVerses: GitaParagraph[]
): Promise<GitaParagraph[]> {
  const run = gitaWriteQueue.then(async () => {
    gitaMemoryCache = null;
    const seedChapter = BHAGAVAD_GITA_LESSONS.find(
      (c) => c.adhyayaNumber === adhyayaNumber
    );

    if (isPostgresConfigured()) {
      await ensurePostgresSchema();
      const pool = getPostgresPool();
      const { rows } = await pool.query<{ verses: GitaParagraph[] }>(
        `SELECT verses FROM guruvani_gita WHERE adhyaya_number = $1 LIMIT 1`,
        [adhyayaNumber]
      );
      const existingCached = Array.isArray(rows[0]?.verses) ? rows[0].verses : [];
      const merged = mergeAndSortGitaVerses(adhyayaNumber, [
        seedChapter?.paragraphs ?? [],
        existingCached,
        newVerses,
      ]);
      await pool.query(
        `INSERT INTO guruvani_gita (adhyaya_number, verses, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (adhyaya_number)
         DO UPDATE SET verses = EXCLUDED.verses, updated_at = NOW()`,
        [adhyayaNumber, JSON.stringify(stripUndefined(merged))]
      );
      return merged;
    }

    if (isFirebaseConfigured()) {
      const ref = getFirestoreDb()
        .collection("guruvani_gita")
        .doc(`adhyaya-${adhyayaNumber}`);
      const doc = await ref.get();
      const data = doc.data() as { verses?: GitaParagraph[] } | undefined;
      const existingCached = Array.isArray(data?.verses) ? data.verses : [];
      const merged = mergeAndSortGitaVerses(adhyayaNumber, [
        seedChapter?.paragraphs ?? [],
        existingCached,
        newVerses,
      ]);
      await ref.set(stripUndefined({ adhyayaNumber, verses: merged }));
      return merged;
    }

    const cache = await readGitaCache();
    const merged = mergeAndSortGitaVerses(adhyayaNumber, [
      seedChapter?.paragraphs ?? [],
      cache[String(adhyayaNumber)] ?? [],
      newVerses,
    ]);
    cache[String(adhyayaNumber)] = merged;
    await atomicWriteGitaCache(cache);
    return merged;
  });
  gitaWriteQueue = run.catch(() => undefined);
  return run;
}
