import { NextResponse } from "next/server";
import { ensureNotesTable, getSql, isDatabaseConfigured } from "@/lib/db";
import { toNoteItem } from "@/lib/notes";

function fallback() {
  return NextResponse.json({ source: "local", fallback: true });
}

type RouteContext = { params: Promise<{ id: string }> };

/**
 * PATCH /api/notes/[id] — toggle `completed`, or set it explicitly when
 * the JSON body carries { completed: boolean }.
 */
export async function PATCH(request: Request, { params }: RouteContext) {
  if (!isDatabaseConfigured) return fallback();
  const { id } = await params;

  let desired: boolean | undefined;
  try {
    const body = (await request.json()) as { completed?: unknown };
    if (typeof body?.completed === "boolean") desired = body.completed;
  } catch {
    // No body is fine: a bare PATCH toggles.
  }

  try {
    await ensureNotesTable();
    const sql = getSql();
    const rows =
      desired === undefined
        ? await sql`
            UPDATE notes SET completed = NOT completed
            WHERE id = ${id}
            RETURNING id, content, category, completed, created_at`
        : await sql`
            UPDATE notes SET completed = ${desired}
            WHERE id = ${id}
            RETURNING id, content, category, completed, created_at`;
    if (rows.length === 0) {
      return NextResponse.json({ error: "Note not found." }, { status: 404 });
    }
    return NextResponse.json({ note: toNoteItem(rows[0]), source: "neon" });
  } catch (err) {
    console.error("PATCH /api/notes/[id] failed:", err);
    return NextResponse.json(
      { error: "Could not update the note." },
      { status: 503 },
    );
  }
}

/** DELETE /api/notes/[id] — remove a note. */
export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!isDatabaseConfigured) return fallback();
  const { id } = await params;
  try {
    await ensureNotesTable();
    const sql = getSql();
    const rows = await sql`
      DELETE FROM notes WHERE id = ${id} RETURNING id`;
    if (rows.length === 0) {
      return NextResponse.json({ error: "Note not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, source: "neon" });
  } catch (err) {
    console.error("DELETE /api/notes/[id] failed:", err);
    return NextResponse.json(
      { error: "Could not delete the note." },
      { status: 503 },
    );
  }
}
