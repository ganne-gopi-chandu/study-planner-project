import { Pool, PoolClient } from "pg";

/**
 * Real Postgres connection pool — works against any Postgres, including
 * Supabase (point DATABASE_URL at your Supabase connection string, nothing
 * else in this file changes). Schema lives in db/schema.sql; apply it once
 * with `npm run db:migrate`.
 *
 * Uses the `pg` driver directly (not Prisma) specifically because Prisma's
 * query engine requires downloading a platform binary at install time,
 * which failed in the original sandboxed build environment. `pg` is a pure
 * JS implementation of the Postgres wire protocol — no binary download, no
 * native compile step — so it works anywhere Node runs, dev or prod.
 */

declare global {
  // eslint-disable-next-line no-var
  var __studyPlannerPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env and point it at your Postgres " +
        "(Supabase or otherwise) — see README 'Setting up the database'."
    );
  }
  return new Pool({
    connectionString,
    // Supabase's pooled connection endpoint requires SSL; local Postgres
    // during development does not use a CA-signed cert, so we relax
    // verification rather than fail local dev. Tighten this if your
    // deployment target requires strict verification.
    ssl: connectionString.includes("localhost") || connectionString.includes("127.0.0.1")
      ? undefined
      : { rejectUnauthorized: false },
    // Without these, a network-level hang (e.g. Supabase's direct
    // connection using IPv6 on a network with broken IPv6 routing) can
    // leave a request stuck indefinitely with no error and no feedback —
    // exactly the "infinite loading skeleton" symptom. Failing fast here
    // means the UI shows a real error instead. If you hit this timeout
    // repeatedly, switch DATABASE_URL to Supabase's "Connection pooling"
    // string (port 6543) instead of the direct one — see README.
    connectionTimeoutMillis: 8000,
    query_timeout: 20000,
    statement_timeout: 20000,
    max: 10,
  });
}

export function getPool(): Pool {
  if (!globalThis.__studyPlannerPool) {
    globalThis.__studyPlannerPool = createPool();
  }
  return globalThis.__studyPlannerPool;
}

export let __queryCount = 0;
export function __resetQueryCountLocal() {
  __queryCount = 0;
}

export async function query<T = any>(text: string, params: any[] = []): Promise<T[]> {
  try {
    const pool = getPool();
    const result = await pool.query(text, params);
    return result.rows as T[];
  } catch (err: any) {
    const isConnectivityIssue =
      err?.message?.includes("timeout") ||
      err?.code === "ECONNREFUSED" ||
      err?.code === "ETIMEDOUT" ||
      err?.code === "ENOTFOUND";
    if (isConnectivityIssue) {
      throw new Error(
        "Couldn't reach the database. If you're using Supabase, make sure DATABASE_URL is the " +
          "'Connection pooling' string (port 6543), not the direct connection string — the direct " +
          "one can hang on networks with incomplete IPv6 support. See README."
      );
    }
    throw err;
  }
}

export async function queryOne<T = any>(text: string, params: any[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

