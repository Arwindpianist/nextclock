import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

/**
 * Neon Postgres access for the notes API.
 *
 * Driver choice (per the Neon agent skills): this app has no ORM and its
 * route handlers run as short-lived serverless functions doing one-shot
 * queries, so the lightweight `@neondatabase/serverless` HTTP driver is
 * the right fit — no Prisma/Drizzle runtime to bloat a clock. The app
 * queries over the pooled `DATABASE_URL`; schema setup (scripts/setup-db.mjs)
 * uses the direct `DATABASE_URL_UNPOOLED`, as migrations should.
 */
export const isDatabaseConfigured = Boolean(process.env.DATABASE_URL);

let cached: NeonQueryFunction<false, false> | undefined;

export function getSql(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set");
  }
  cached ??= neon(url);
  return cached;
}

// The table is created by `npm run db:setup`; this idempotent check is a
// safety net so a fresh environment serves notes instead of 500s. It runs
// at most once per server process.
let tableReady: Promise<void> | undefined;

export function ensureNotesTable(): Promise<void> {
  tableReady ??= (async () => {
    const sql = getSql();
    await sql.query(
      `CREATE TABLE IF NOT EXISTS notes (
         id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
         content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 500),
         category TEXT NOT NULL DEFAULT 'todo' CHECK (category IN ('todo', 'get')),
         completed BOOLEAN NOT NULL DEFAULT false,
         created_at TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );
    await sql.query(
      `CREATE INDEX IF NOT EXISTS notes_active_created_idx
         ON notes (created_at DESC) WHERE completed = false`,
    );
  })().catch((err: unknown) => {
    tableReady = undefined; // allow a later request to retry
    throw err;
  });
  return tableReady;
}
