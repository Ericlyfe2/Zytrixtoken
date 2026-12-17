/**
 * Postgres access for the server only. Uses the pooled DATABASE_URL from Neon.
 * One Pool per process, kept on globalThis so dev hot reload does not leak pools.
 * On Vercel (Fluid compute) the pool is attached so idle connections are closed
 * before the function is suspended. Elsewhere that call does nothing.
 */
import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";

const { Pool } = pg;

type GlobalWithPool = typeof globalThis & { __vtPool?: pg.Pool };

export function pool(): pg.Pool {
  const g = globalThis as GlobalWithPool;
  if (!g.__vtPool) {
    // Neon writes sslmode=require, which pg treats as verify-full and warns about.
    // Saying verify-full keeps the same certificate checks without the warning.
    const connectionString = process.env.DATABASE_URL?.replace(/([?&]sslmode=)require\b/, "$1verify-full");
    if (!connectionString) throw new Error("DATABASE_URL is not set");
    g.__vtPool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5_000 });
    attachDatabasePool(g.__vtPool);
  }
  return g.__vtPool;
}

export async function query<T>(text: string, params: unknown[] = []): Promise<T[]> {
  const result = await pool().query(text, params as never[]);
  return result.rows as T[];
}

export async function queryOne<T>(text: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}
