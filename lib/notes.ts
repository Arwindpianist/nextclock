export type NoteCategory = "todo" | "get";

export interface NoteItem {
  id: string;
  content: string;
  category: NoteCategory;
  completed: boolean;
  /** ISO-8601 timestamp. */
  created_at: string;
}

export const NOTE_CATEGORIES: readonly NoteCategory[] = ["todo", "get"];

export function isNoteCategory(v: unknown): v is NoteCategory {
  return v === "todo" || v === "get";
}

/** Coerce an unknown API payload field into a valid category. */
export function toNoteCategory(v: unknown): NoteCategory {
  return isNoteCategory(v) ? v : "todo";
}

/** Normalize a database row (or loose object) into a NoteItem. */
export function toNoteItem(row: Record<string, unknown>): NoteItem {
  const created =
    row.created_at instanceof Date
      ? row.created_at.toISOString()
      : String(row.created_at ?? new Date().toISOString());
  return {
    id: String(row.id),
    content: String(row.content ?? ""),
    category: toNoteCategory(row.category),
    completed: row.completed === true,
    created_at: created,
  };
}

/** Newest first; for the manager view, active items before completed. */
export function sortNotes(notes: NoteItem[], all: boolean): NoteItem[] {
  return [...notes].sort((a, b) => {
    if (all && a.completed !== b.completed) return a.completed ? 1 : -1;
    return b.created_at.localeCompare(a.created_at);
  });
}
