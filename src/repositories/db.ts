import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { SanskritDbSchema } from "@/domain/types";
import { buildSeedDatabase } from "@/domain/seedData";
import {
  getFirebaseBucket,
  getFirestoreDb,
  isFirebaseConfigured,
  stripUndefined,
} from "@/lib/firebaseAdmin";
import {
  ensurePostgresSchema,
  getPostgresPool,
  isPostgresConfigured,
  withPostgresTx,
} from "@/lib/postgresDb";
import { detectVerifiedUploadType } from "@/lib/fileValidation";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "sanskrit-db.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

const COLLECTION_KEYS: Array<keyof SanskritDbSchema> = [
  "users",
  "sessions",
  "chapters",
  "tests",
  "homework",
  "tracker",
  "notifications",
  "voiceSessions",
];

let writeQueue: Promise<unknown> = Promise.resolve();
let firebaseStorageMissingUntil = 0;

function assertStorageAvailable(): void {
  if (
    !isPostgresConfigured() &&
    !isFirebaseConfigured() &&
    process.env.VERCEL === "1"
  ) {
    throw new Error(
      "Database credentials are not configured on Vercel. Add Postgres (DATABASE_URL) or Firebase credentials in Vercel Environment Variables."
    );
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const docReadCache = new Map<string, CacheEntry<unknown>>();
const userListCache = new Map<string, CacheEntry<unknown[]>>();

function getCachedValue<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string
): T | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (hit.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return structuredClone(hit.value);
}

function setCachedValue<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number
): void {
  if (cache.size > 4000) {
    cache.clear();
  }
  cache.set(key, { value: structuredClone(value), expiresAt: Date.now() + ttlMs });
}

export function invalidateDbCache(
  collectionKey: keyof SanskritDbSchema,
  id?: string,
  userId?: string
): void {
  if (id) {
    docReadCache.delete(`${collectionKey}:${id}`);
  }
  if (userId) {
    userListCache.delete(`${collectionKey}:userId:${userId}`);
  } else {
    for (const k of userListCache.keys()) {
      if (k.startsWith(`${collectionKey}:`)) {
        userListCache.delete(k);
      }
    }
  }
}

async function ensureDirs(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

function emptySchema(): SanskritDbSchema {
  return {
    users: [],
    sessions: [],
    chapters: [],
    tests: [],
    homework: [],
    tracker: [],
    notifications: [],
    voiceSessions: [],
  };
}

function shouldSeedDemoUser(): boolean {
  return (
    process.env.VERCEL_ENV !== "production" ||
    process.env.ENABLE_DEMO_LOGIN === "true"
  );
}

async function readDbFromFirestore(): Promise<SanskritDbSchema> {
  const db = getFirestoreDb();
  const snapshots = await Promise.all(
    COLLECTION_KEYS.map((key) => db.collection(`guruvani_${key}`).get())
  );

  const schema = emptySchema();
  COLLECTION_KEYS.forEach((key, idx) => {
    const items = snapshots[idx].docs.map((d) => d.data());
    (schema[key] as unknown[]) = items;
  });

  if (schema.users.length === 0 && shouldSeedDemoUser()) {
    const seeded = buildSeedDatabase();
    await syncDbDiffToFirestore(emptySchema(), seeded);
    return seeded;
  }

  return schema;
}

async function syncDbDiffToFirestore(
  before: SanskritDbSchema,
  after: SanskritDbSchema
): Promise<void> {
  const db = getFirestoreDb();
  const ops: Array<
    | { type: "set"; collection: string; id: string; data: unknown }
    | { type: "delete"; collection: string; id: string }
  > = [];

  for (const key of COLLECTION_KEYS) {
    const colName = `guruvani_${key}`;
    const prevMap = new Map<string, string>();
    for (const item of before[key] as Array<{ id: string }>) {
      prevMap.set(item.id, JSON.stringify(stripUndefined(item)));
    }

    const nextIds = new Set<string>();
    for (const item of after[key] as Array<{ id: string }>) {
      nextIds.add(item.id);
      const cleaned = stripUndefined(item);
      const serialized = JSON.stringify(cleaned);
      if (prevMap.get(item.id) !== serialized) {
        ops.push({ type: "set", collection: colName, id: item.id, data: cleaned });
      }
    }

    for (const prevId of prevMap.keys()) {
      if (!nextIds.has(prevId)) {
        ops.push({ type: "delete", collection: colName, id: prevId });
      }
    }
  }

  // Firestore batches support up to 500 operations per commit
  for (let i = 0; i < ops.length; i += 400) {
    const batch = db.batch();
    for (const op of ops.slice(i, i + 400)) {
      const ref = db.collection(op.collection).doc(op.id);
      if (op.type === "set") {
        batch.set(ref, op.data as Record<string, unknown>);
      } else {
        batch.delete(ref);
      }
    }
    await batch.commit();
  }
}

export async function readDb(): Promise<SanskritDbSchema> {
  assertStorageAvailable();

  if (isFirebaseConfigured()) {
    return readDbFromFirestore();
  }

  await ensureDirs();
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<SanskritDbSchema>;
    return {
      users: parsed.users ?? [],
      sessions: parsed.sessions ?? [],
      chapters: parsed.chapters ?? [],
      tests: parsed.tests ?? [],
      homework: parsed.homework ?? [],
      tracker: parsed.tracker ?? [],
      notifications: parsed.notifications ?? [],
      voiceSessions: parsed.voiceSessions ?? [],
    };
  } catch {
    const seeded = shouldSeedDemoUser() ? buildSeedDatabase() : emptySchema();
    await atomicWriteDb(seeded);
    return seeded;
  }
}

async function atomicWriteDb(data: SanskritDbSchema): Promise<void> {
  await ensureDirs();
  const tmpPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpPath, DB_PATH);
}

export function withDbWrite<T>(
  mutator: (db: SanskritDbSchema) => Promise<T> | T
): Promise<T> {
  const run = writeQueue.then(async () => {
    const before = await readDb();
    const draft = structuredClone(before);
    const result = await mutator(draft);
    if (isFirebaseConfigured()) {
      await syncDbDiffToFirestore(before, draft);
    } else {
      await atomicWriteDb(draft);
    }
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

export async function queryCollectionWhere<T>(
  collectionKey: keyof SanskritDbSchema,
  field: string,
  value: string,
  limitCount?: number
): Promise<T[]> {
  assertStorageAvailable();

  const cacheKey =
    limitCount === undefined ? `${collectionKey}:${field}:${value}` : "";
  if (cacheKey && field === "userId") {
    const cached = getCachedValue(userListCache, cacheKey);
    if (cached) return cached as T[];
  }

  let results: T[];
  if (isPostgresConfigured()) {
    await ensurePostgresSchema();
    const pool = getPostgresPool();
    const limitClause = limitCount !== undefined ? ` LIMIT ${Math.max(1, limitCount)}` : "";
    if (field === "userId") {
      const { rows } = await pool.query<{ data: T }>(
        `SELECT data FROM guruvani_records WHERE collection = $1 AND user_id = $2${limitClause}`,
        [collectionKey, value]
      );
      results = rows.map((r) => r.data);
    } else if (field === "email") {
      const { rows } = await pool.query<{ data: T }>(
        `SELECT data FROM guruvani_records WHERE collection = $1 AND email = $2${limitClause}`,
        [collectionKey, value]
      );
      results = rows.map((r) => r.data);
    } else {
      const { rows } = await pool.query<{ data: T }>(
        `SELECT data FROM guruvani_records WHERE collection = $1 AND data ->> $2 = $3${limitClause}`,
        [collectionKey, field, value]
      );
      results = rows.map((r) => r.data);
    }
  } else if (isFirebaseConfigured()) {
    let query = getFirestoreDb()
      .collection(`guruvani_${collectionKey}`)
      .where(field, "==", value);
    if (limitCount !== undefined) {
      query = query.limit(limitCount);
    }
    const snap = await query.get();
    results = snap.docs.map((d) => d.data() as T);
  } else {
    const db = await readDb();
    const list = (db[collectionKey] as unknown as Array<Record<string, unknown>>).filter(
      (item) => item[field] === value
    ) as unknown as T[];
    results = limitCount !== undefined ? list.slice(0, limitCount) : list;
  }

  if (cacheKey && field === "userId") {
    setCachedValue(userListCache, cacheKey, results as unknown[], 15_000);
  }
  return results;
}

export async function queryDocsByUser<T>(
  collectionKey: keyof SanskritDbSchema,
  userId: string
): Promise<T[]> {
  return queryCollectionWhere<T>(collectionKey, "userId", userId);
}

export async function getDocById<T>(
  collectionKey: keyof SanskritDbSchema,
  id: string
): Promise<T | null> {
  assertStorageAvailable();

  const shouldCache = collectionKey === "sessions" || collectionKey === "users";
  const cacheKey = `${collectionKey}:${id}`;
  if (shouldCache) {
    const cached = getCachedValue(docReadCache, cacheKey);
    if (cached !== undefined) return cached as T | null;
  }

  let docVal: T | null = null;
  if (isPostgresConfigured()) {
    await ensurePostgresSchema();
    const { rows } = await getPostgresPool().query<{ data: T }>(
      `SELECT data FROM guruvani_records WHERE collection = $1 AND id = $2 LIMIT 1`,
      [collectionKey, id]
    );
    docVal = rows[0]?.data ?? null;
  } else if (isFirebaseConfigured()) {
    const doc = await getFirestoreDb()
      .collection(`guruvani_${collectionKey}`)
      .doc(id)
      .get();
    docVal = doc.exists ? (doc.data() as T) : null;
  } else {
    const db = await readDb();
    docVal =
      (db[collectionKey] as unknown as Array<T & { id: string }>).find(
        (d) => d.id === id
      ) ?? null;
  }

  if (shouldCache && docVal) {
    setCachedValue(docReadCache, cacheKey, docVal, 45_000);
  }
  return docVal;
}

export async function setDocById<T extends { id: string }>(
  collectionKey: keyof SanskritDbSchema,
  doc: T,
  localPrepend = false
): Promise<T> {
  assertStorageAvailable();
  const rec = doc as unknown as { userId?: string; email?: string };
  invalidateDbCache(collectionKey, doc.id, rec.userId);

  if (isPostgresConfigured()) {
    await ensurePostgresSchema();
    const cleaned = stripUndefined(doc);
    await getPostgresPool().query(
      `INSERT INTO guruvani_records (collection, id, user_id, email, data, updated_at)
       VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
       ON CONFLICT (collection, id)
       DO UPDATE SET user_id = EXCLUDED.user_id, email = EXCLUDED.email, data = EXCLUDED.data, updated_at = NOW()`,
      [
        collectionKey,
        doc.id,
        rec.userId ?? null,
        rec.email ? rec.email.toLowerCase() : null,
        JSON.stringify(cleaned),
      ]
    );
    return doc;
  }

  if (isFirebaseConfigured()) {
    await getFirestoreDb()
      .collection(`guruvani_${collectionKey}`)
      .doc(doc.id)
      .set(stripUndefined(doc) as Record<string, unknown>);
    return doc;
  }

  return withDbWrite((db) => {
    const list = db[collectionKey] as unknown as Array<T>;
    const idx = list.findIndex((item) => item.id === doc.id);
    if (idx >= 0) {
      list[idx] = doc;
    } else if (localPrepend) {
      list.unshift(doc);
    } else {
      list.push(doc);
    }
    return doc;
  });
}

export async function mutateDocById<T extends { id: string }>(
  collectionKey: keyof SanskritDbSchema,
  id: string,
  mutator: (doc: T) => T | null
): Promise<T | null> {
  assertStorageAvailable();

  if (isPostgresConfigured()) {
    const updated = await withPostgresTx(async (client) => {
      const { rows } = await client.query<{ data: T }>(
        `SELECT data FROM guruvani_records WHERE collection = $1 AND id = $2 FOR UPDATE`,
        [collectionKey, id]
      );
      if (!rows[0]) return null;
      const next = mutator(structuredClone(rows[0].data));
      if (!next) return null;
      const rec = next as unknown as { userId?: string; email?: string };
      await client.query(
        `UPDATE guruvani_records
         SET user_id = $3, email = $4, data = $5::jsonb, updated_at = NOW()
         WHERE collection = $1 AND id = $2`,
        [
          collectionKey,
          id,
          rec.userId ?? null,
          rec.email ? rec.email.toLowerCase() : null,
          JSON.stringify(stripUndefined(next)),
        ]
      );
      return next;
    });
    const rec = updated as unknown as { userId?: string } | null;
    invalidateDbCache(collectionKey, id, rec?.userId);
    return updated;
  }

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const ref = db.collection(`guruvani_${collectionKey}`).doc(id);
    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return null;
      const next = mutator(structuredClone(snap.data() as T));
      if (!next) return null;
      tx.set(ref, stripUndefined(next) as Record<string, unknown>);
      return next;
    });
    const rec = updated as unknown as { userId?: string } | null;
    invalidateDbCache(collectionKey, id, rec?.userId);
    return updated;
  }

  return withDbWrite((db) => {
    const list = db[collectionKey] as unknown as Array<T>;
    const idx = list.findIndex((item) => item.id === id);
    if (idx < 0) return null;
    const updated = mutator(list[idx]);
    if (!updated) return null;
    list[idx] = updated;
    const rec = updated as unknown as { userId?: string };
    invalidateDbCache(collectionKey, id, rec.userId);
    return updated;
  });
}

export async function deleteDocById(
  collectionKey: keyof SanskritDbSchema,
  id: string
): Promise<boolean> {
  assertStorageAvailable();
  invalidateDbCache(collectionKey, id);

  if (isPostgresConfigured()) {
    await ensurePostgresSchema();
    const res = await getPostgresPool().query(
      `DELETE FROM guruvani_records WHERE collection = $1 AND id = $2`,
      [collectionKey, id]
    );
    return (res.rowCount ?? 0) > 0;
  }

  if (isFirebaseConfigured()) {
    await getFirestoreDb()
      .collection(`guruvani_${collectionKey}`)
      .doc(id)
      .delete();
    return true;
  }

  return withDbWrite((db) => {
    const list = db[collectionKey] as Array<{ id: string }>;
    const idx = list.findIndex((item) => item.id === id);
    if (idx < 0) return false;
    list.splice(idx, 1);
    return true;
  });
}

export async function saveUploadedFile(
  userId: string,
  subFolder: "chapters" | "homework",
  originalName: string,
  buffer: Buffer
): Promise<{ relativePath: string; publicUrl: string; absolutePath: string }> {
  assertStorageAvailable();

  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  const verified = detectVerifiedUploadType(buffer, ["pdf", "image"]);
  const fallbackExt =
    path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, "") ||
    ".bin";
  const safeExt = verified?.ext ?? fallbackExt;
  const contentType = verified?.mime ?? "application/octet-stream";

  const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`;
  const relativePath = `${safeUser}/${subFolder}/${fileName}`;

  if (isPostgresConfigured()) {
    if (buffer.length <= 4 * 1024 * 1024) {
      await ensurePostgresSchema();
      const docId = relativePath.replace(/\//g, "__");
      await getPostgresPool().query(
        `INSERT INTO guruvani_files (doc_id, relative_path, content_type, data_base64)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (doc_id)
         DO UPDATE SET data_base64 = EXCLUDED.data_base64, content_type = EXCLUDED.content_type`,
        [docId, relativePath, contentType, buffer.toString("base64")]
      );
    }
    return {
      relativePath,
      publicUrl: `/api/uploads/${relativePath}`,
      absolutePath: `pg:${relativePath}`,
    };
  }

  if (isFirebaseConfigured()) {
    const objectPath = `uploads/${relativePath}`;
    let storedInBucket = false;
    if (Date.now() > firebaseStorageMissingUntil) {
      try {
        const bucket = getFirebaseBucket();
        await bucket.file(objectPath).save(buffer, {
          resumable: false,
          metadata: {
            contentType,
            cacheControl: "private, max-age=3600",
          },
        });
        storedInBucket = true;
      } catch (storageErr) {
        const msg = storageErr instanceof Error ? storageErr.message : String(storageErr);
        if (/bucket does not exist|not found|404/i.test(msg)) {
          firebaseStorageMissingUntil = Date.now() + 10 * 60_000;
        }
        console.warn(
          "Firebase Storage bucket unavailable; falling back cleanly:",
          msg
        );
      }
    }

    if (!storedInBucket && buffer.length <= 700 * 1024) {
      // Spark free plan or unprovisioned Storage bucket: store files <= 700 KB in Firestore cleanly
      try {
        const docId = relativePath.replace(/\//g, "__");
        await getFirestoreDb()
          .collection("guruvani_files")
          .doc(docId)
          .set({
            relativePath,
            contentType,
            dataBase64: buffer.toString("base64"),
            createdAt: new Date().toISOString(),
          });
      } catch (fsErr) {
        console.warn("Firestore file fallback write skipped:", fsErr);
      }
    }

    return {
      relativePath,
      publicUrl: `/api/uploads/${relativePath}`,
      absolutePath: objectPath,
    };
  }

  await ensureDirs();
  const targetDir = path.join(UPLOADS_DIR, safeUser, subFolder);
  await fs.mkdir(targetDir, { recursive: true });
  const absolutePath = path.join(targetDir, fileName);
  await fs.writeFile(absolutePath, buffer);
  return {
    relativePath,
    publicUrl: `/api/uploads/${relativePath}`,
    absolutePath,
  };
}

export function resolveUploadPath(segments: string[]): string | null {
  const cleaned = segments.filter(
    (s) => s && s !== "." && s !== ".." && !s.includes("\\")
  );
  if (cleaned.length !== segments.length || cleaned.length === 0) return null;
  const resolved = path.resolve(UPLOADS_DIR, ...cleaned);
  if (!resolved.startsWith(path.resolve(UPLOADS_DIR) + path.sep)) {
    return null;
  }
  return resolved;
}

export async function readUploadedFileBuffer(
  segments: string[]
): Promise<Buffer | null> {
  const cleaned = segments.filter(
    (s) =>
      s &&
      s !== "." &&
      s !== ".." &&
      !s.includes("\\") &&
      !s.includes("\0")
  );
  if (cleaned.length !== segments.length || cleaned.length === 0) return null;

  if (isPostgresConfigured()) {
    try {
      await ensurePostgresSchema();
      const docId = cleaned.join("__");
      const { rows } = await getPostgresPool().query<{ data_base64: string }>(
        `SELECT data_base64 FROM guruvani_files WHERE doc_id = $1 LIMIT 1`,
        [docId]
      );
      return rows[0]?.data_base64
        ? Buffer.from(rows[0].data_base64, "base64")
        : null;
    } catch {
      return null;
    }
  }

  if (isFirebaseConfigured()) {
    try {
      const bucket = getFirebaseBucket();
      const [buf] = await bucket.file(`uploads/${cleaned.join("/")}`).download();
      return buf;
    } catch {
      try {
        const docId = cleaned.join("__");
        const doc = await getFirestoreDb()
          .collection("guruvani_files")
          .doc(docId)
          .get();
        const data = doc.data() as { dataBase64?: string } | undefined;
        return data?.dataBase64 ? Buffer.from(data.dataBase64, "base64") : null;
      } catch {
        return null;
      }
    }
  }

  const absPath = resolveUploadPath(cleaned);
  if (!absPath) return null;
  try {
    return await fs.readFile(/*turbopackIgnore: true*/ absPath);
  } catch {
    return null;
  }
}
