import { Pool, PoolClient } from "pg";
import { attachDatabasePool } from "@vercel/functions";

function getPostgresConnectionString(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL_POOLED,
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL,
  ];
  for (const c of candidates) {
    const trimmed = c?.trim();
    if (trimmed) return trimmed;
  }
  return undefined;
}

export function isPostgresConfigured(): boolean {
  return Boolean(getPostgresConnectionString());
}

let cachedPool: Pool | null = null;
let schemaReadyPromise: Promise<void> | null = null;

export function getPostgresPool(): Pool {
  if (cachedPool) return cachedPool;
  const connectionString = getPostgresConnectionString();
  if (!connectionString) {
    throw new Error("PostgreSQL connection string is not configured.");
  }

  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

  cachedPool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });

  attachDatabasePool(cachedPool);
  return cachedPool;
}

/**
 * Ensures required tables & indexes exist once per Node instance.
 */
export async function ensurePostgresSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const pool = getPostgresPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS guruvani_records (
          collection TEXT NOT NULL,
          id TEXT NOT NULL,
          user_id TEXT,
          email TEXT,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (collection, id)
        );
        CREATE INDEX IF NOT EXISTS idx_guruvani_records_user
          ON guruvani_records (collection, user_id);
        CREATE INDEX IF NOT EXISTS idx_guruvani_records_email
          ON guruvani_records (collection, email);

        CREATE TABLE IF NOT EXISTS guruvani_gita (
          adhyaya_number INTEGER PRIMARY KEY,
          verses JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS guruvani_files (
          doc_id TEXT PRIMARY KEY,
          relative_path TEXT NOT NULL,
          content_type TEXT NOT NULL,
          data_base64 TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export async function withPostgresTx<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  await ensurePostgresSchema();
  const client = await getPostgresPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
