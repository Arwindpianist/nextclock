import { NextResponse } from "next/server";
import { ensureNotesTable, getSql, isDatabaseConfigured } from "@/lib/db";
import { toNoteCategory, toNoteItem } from "@/lib/notes";

// Graceful fallback contract: when DATABASE_URL is absent the API does
// not error — it tells the client to use its localStorage store instead,
// so the clock keeps working in any environment.
function fallback() {
  return NextResponse.json({ notes: [], source: "local", fallback: true });
}

/**
 * GET /api/notes — active (uncompleted) notes, newest first.
 * GET /api/notes?all=true — everything (manager view), active first.
 */
export async function GET(request: Request) {
  if (!isDatabaseConfigured) return fallback();
  const all = new URL(request.url).searchParams.get("all") === "true";
  try {
    await ensureNotesTable();
    const sql = getSql();
    const rows = all
      ? await sql`
          SELECT id, content, category, completed, created_at
          FROM notes
          ORDER BY completed ASC, created_at DESC
          LIMIT 200`
      : await sql`
          SELECT id, content, category, completed, created_at
          FROM notes
          WHERE completed = false
          ORDER BY created_at DESC
          LIMIT 100`;
    return NextResponse.json({ notes: rows.map(toNoteItem), source: "neon" });
  } catch (err) {
    console.error("GET /api/notes failed:", err);
    return NextResponse.json(
      { error: "Notes are temporarily unavailable." },
      { status: 503 },
    );
  }
}

/** POST /api/notes — create a note from { content, category }. */
export async function POST(request: Request) {
  if (!isDatabaseConfigured) return fallback();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const { content, category } = (body ?? {}) as {
    content?: unknown;
    category?: unknown;
  };
  const text = typeof content === "string" ? content.trim() : "";
  if (!text || text.length > 500) {
    return NextResponse.json(
      { error: "content must be 1–500 characters." },
      { status: 400 },
    );
  }
  try {
    await ensureNotesTable();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO notes (content, category)
      VALUES (${text}, ${toNoteCategory(category)})
      RETURNING id, content, category, completed, created_at`;
    return NextResponse.json(
      { note: toNoteItem(rows[0]), source: "neon" },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/notes failed:", err);
    return NextResponse.json(
      { error: "Could not save the note." },
      { status: 503 },
    );
  }
}
