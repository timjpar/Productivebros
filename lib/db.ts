import "server-only";
import pg from "pg";

const g = globalThis as unknown as { pool?: pg.Pool };

function pool() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!g.pool) {
    g.pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 5_000 });
    // An idle connection dropped by the database must not take the process down.
    g.pool.on("error", (e) => console.error("Idle database connection failed", e.message));
  }
  return g.pool;
}

export async function q<T extends pg.QueryResultRow>(sql: string, params: unknown[] = []) {
  return (await pool().query<T>(sql, params)).rows;
}

export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>) {
  const c = await pool().connect();
  try {
    await c.query("begin");
    const out = await fn(c);
    await c.query("commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
