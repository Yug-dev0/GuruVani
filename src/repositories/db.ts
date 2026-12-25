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

function assertStorageAvailable(): void {
  if (!isFirebaseConfigured() && process.env.VERCEL === "1") {
    throw new Error(
      "Firebase database credentials are not configured on Vercel. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in Vercel Environment Variables."
    );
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

  if (isFirebaseConfigured()) {
    let query = getFirestoreDb()
      .collection(`guruvani_${collectionKey}`)
      .where(field, "==", value);
    if (limitCount !== undefined) {
      query = query.limit(limitCount);
    }
    const snap = await query.get();
    return snap.docs.map((d) => d.data() as T);
  }

  const db = await readDb();
  const list = (db[collectionKey] as unknown as Array<Record<string, unknown>>).filter(
    (item) => item[field] === value
  ) as unknown as T[];
  return limitCount !== undefined ? list.slice(0, limitCount) : list;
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

  if (isFirebaseConfigured()) {
    const doc = await getFirestoreDb()
      .collection(`guruvani_${collectionKey}`)
      .doc(id)
      .get();
    return doc.exists ? (doc.data() as T) : null;
  }

  const db = await readDb();
  return (
    (db[collectionKey] as unknown as Array<T & { id: string }>).find(
      (d) => d.id === id
    ) ?? null
  );
}

export async function setDocById<T extends { id: string }>(
  collectionKey: keyof SanskritDbSchema,
  doc: T,
  localPrepend = false
): Promise<T> {
  assertStorageAvailable();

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

  if (isFirebaseConfigured()) {
    const db = getFirestoreDb();
    const ref = db.collection(`guruvani_${collectionKey}`).doc(id);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return null;
      const updated = mutator(structuredClone(snap.data() as T));
      if (!updated) return null;
      tx.set(ref, stripUndefined(updated) as Record<string, unknown>);
      return updated;
    });
  }

  return withDbWrite((db) => {
    const list = db[collectionKey] as unknown as Array<T>;
    const idx = list.findIndex((item) => item.id === id);
    if (idx < 0) return null;
    const updated = mutator(list[idx]);
    if (!updated) return null;
    list[idx] = updated;
    return updated;
  });
}

export async function deleteDocById(
  collectionKey: keyof SanskritDbSchema,
  id: string
): Promise<boolean> {
  assertStorageAvailable();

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

  if (isFirebaseConfigured()) {
    const objectPath = `uploads/${relativePath}`;
    try {
      const bucket = getFirebaseBucket();
      await bucket.file(objectPath).save(buffer, {
        resumable: false,
        metadata: {
          contentType,
          cacheControl: "private, max-age=3600",
        },
      });
    } catch (storageErr) {
      // Spark free plan or unprovisioned Storage bucket: store files <= 700 KB in Firestore cleanly
      if (buffer.length <= 700 * 1024) {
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
      } else {
        console.warn(
          "Firebase Storage bucket unavailable; skipping binary file persistence for >700KB upload (AI analysis proceeds cleanly):",
          storageErr
        );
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
