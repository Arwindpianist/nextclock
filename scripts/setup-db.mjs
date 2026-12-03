// Pushes db/schema.sql to the Neon `nextclock` database.
//
//   npm run db:setup
//
// Uses DATABASE_URL_UNPOOLED (the direct connection) for DDL, per Neon
// guidance that migrations must not run over the pooled connection. The
// app itself reads DATABASE_URL (pooled) at runtime.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // File absent is fine; the next candidate (or real env) may provide it.
  }
}

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.error(
    "No DATABASE_URL(_UNPOOLED) found. Run `neon deploy` first to pull env vars.",
  );
  process.exit(1);
}

const sql = neon(url);

// Split the schema into individual statements (comments stripped first,
// as they may contain semicolons).
const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n");
const statements = schema
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

for (const statement of statements) {
  await sql.query(statement);
  console.log(`ok: ${statement.split("\n")[0].slice(0, 72)}…`);
}

const cols = await sql`
  SELECT column_name FROM information_schema.columns
  WHERE table_name = 'notes' ORDER BY ordinal_position`;
console.log(
  `notes table ready (${cols.map((c) => c.column_name).join(", ")}).`,
);
