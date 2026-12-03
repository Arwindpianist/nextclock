"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  sortNotes,
  type NoteCategory,
  type NoteItem,
} from "@/lib/notes";

const LOCAL_KEY = "nextclock:notes-local";

export type NotesScope = "active" | "all";
export type NotesSource = "neon" | "local";

/**
 * Notes data hook shared by the clock (floating pills) and /notes.
 *
 * Primary store is the Neon-backed /api/notes. If the API reports the
 * graceful fallback (no DATABASE_URL) or is unreachable, the hook
 * transparently switches to a localStorage store so the clock never
 * breaks. With `poll: true` it refetches every 5 seconds and on window
 * focus, so notes added from another device pop in on their own.
 */
export function useNotes({
  scope = "active",
  poll = false,
}: { scope?: NotesScope; poll?: boolean } = {}) {
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [source, setSource] = useState<NotesSource>("neon");
  const [loaded, setLoaded] = useState(false);
  const sourceRef = useRef<NotesSource>("neon");
  const notesRef = useRef<NoteItem[]>([]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  const applySource = useCallback((s: NotesSource) => {
    sourceRef.current = s;
    setSource(s);
  }, []);

  // ---- localStorage store (fallback) ----

  const readLocalAll = useCallback((): NoteItem[] => {
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (n): n is NoteItem =>
          typeof n === "object" &&
          n !== null &&
          typeof (n as NoteItem).id === "string" &&
          typeof (n as NoteItem).content === "string",
      );
    } catch {
      return [];
    }
  }, []);

  const deriveLocal = useCallback((): NoteItem[] => {
    const all = readLocalAll();
    return sortNotes(
      scope === "all" ? all : all.filter((n) => !n.completed),
      scope === "all",
    );
  }, [readLocalAll, scope]);

  const writeLocalAll = useCallback(
    (all: NoteItem[]) => {
      try {
        window.localStorage.setItem(LOCAL_KEY, JSON.stringify(all));
      } catch {}
    },
    [],
  );

  const loadLocal = useCallback(() => {
    applySource("local");
    setNotes(deriveLocal());
    setLoaded(true);
  }, [applySource, deriveLocal]);

  // ---- server store ----

  const refresh = useCallback(async () => {
    if (sourceRef.current === "local") {
      setNotes(deriveLocal());
      setLoaded(true);
      return;
    }
    try {
      const res = await fetch(
        scope === "all" ? "/api/notes?all=true" : "/api/notes",
        { cache: "no-store" },
      );
      const data: unknown = await res.json().catch(() => null);
      const payload = data as { fallback?: boolean; notes?: NoteItem[] } | null;
      if (!res.ok || !payload || payload.fallback) {
        loadLocal();
        return;
      }
      setNotes(Array.isArray(payload.notes) ? payload.notes : []);
      setLoaded(true);
    } catch {
      loadLocal();
    }
  }, [deriveLocal, loadLocal, scope]);

  useEffect(() => {
    // Deferred so the fetch (and its state updates) run outside the
    // effect body itself.
    const id = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(id);
  }, [refresh]);

  useEffect(() => {
    if (!poll) return;
    const interval = window.setInterval(() => void refresh(), 5000);
    const onFocus = () => void refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll, refresh]);

  // ---- mutations ----

  const addNote = useCallback(
    async (content: string, category: NoteCategory): Promise<boolean> => {
      const text = content.trim();
      if (!text) return false;

      if (sourceRef.current === "local") {
        const note: NoteItem = {
          id: crypto.randomUUID(),
          content: text,
          category,
          completed: false,
          created_at: new Date().toISOString(),
        };
        writeLocalAll([note, ...readLocalAll()]);
        setNotes(deriveLocal());
        return true;
      }

      const temp: NoteItem = {
        id: `temp-${crypto.randomUUID()}`,
        content: text,
        category,
        completed: false,
        created_at: new Date().toISOString(),
      };
      setNotes((prev) => sortNotes([temp, ...prev], scope === "all"));
      try {
        const res = await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: text, category }),
        });
        const data: unknown = await res.json().catch(() => null);
        const payload = data as { fallback?: boolean; note?: NoteItem } | null;
        if (payload?.fallback) {
          // Server has no DB here: keep the note locally instead.
          applySource("local");
          writeLocalAll([{ ...temp, id: crypto.randomUUID() }, ...readLocalAll()]);
          setNotes(deriveLocal());
          return true;
        }
        if (!res.ok || !payload?.note) throw new Error("create failed");
        setNotes((prev) =>
          sortNotes(
            prev.map((n) => (n.id === temp.id ? payload.note! : n)),
            scope === "all",
          ),
        );
        return true;
      } catch {
        // Keep the user's note rather than losing it: drop to local.
        applySource("local");
        writeLocalAll([{ ...temp, id: crypto.randomUUID() }, ...readLocalAll()]);
        setNotes(deriveLocal());
        return true;
      }
    },
    [applySource, deriveLocal, readLocalAll, scope, writeLocalAll],
  );

  const setCompleted = useCallback(
    async (id: string, completed: boolean) => {
      if (sourceRef.current === "local") {
        writeLocalAll(
          readLocalAll().map((n) => (n.id === id ? { ...n, completed } : n)),
        );
        setNotes(deriveLocal());
        return;
      }
      const snapshot = notesRef.current;
      setNotes((prev) =>
        scope === "all"
          ? sortNotes(
              prev.map((n) => (n.id === id ? { ...n, completed } : n)),
              true,
            )
          : prev.filter((n) => n.id !== id),
      );
      try {
        const res = await fetch(`/api/notes/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ completed }),
        });
        const data: unknown = await res.json().catch(() => null);
        if ((data as { fallback?: boolean } | null)?.fallback) {
          applySource("local");
          writeLocalAll(
            readLocalAll().length > 0
              ? readLocalAll().map((n) =>
                  n.id === id ? { ...n, completed } : n,
                )
              : snapshot.map((n) =>
                  n.id === id ? { ...n, completed } : n,
                ),
          );
          setNotes(deriveLocal());
          return;
        }
        if (!res.ok) throw new Error("patch failed");
      } catch {
        setNotes(snapshot); // roll back the optimistic update
      }
    },
    [applySource, deriveLocal, readLocalAll, scope, writeLocalAll],
  );

  const toggleNote = useCallback(
    async (id: string) => {
      const note = notesRef.current.find((n) => n.id === id);
      // In "all" scope the current state is visible; in the clock's
      // active-only scope the note is by definition uncompleted.
      await setCompleted(id, note ? !note.completed : true);
    },
    [setCompleted],
  );

  const deleteNote = useCallback(
    async (id: string) => {
      if (sourceRef.current === "local") {
        writeLocalAll(readLocalAll().filter((n) => n.id !== id));
        setNotes(deriveLocal());
        return;
      }
      const snapshot = notesRef.current;
      setNotes((prev) => prev.filter((n) => n.id !== id));
      try {
        const res = await fetch(`/api/notes/${id}`, { method: "DELETE" });
        const data: unknown = await res.json().catch(() => null);
        if ((data as { fallback?: boolean } | null)?.fallback) {
          applySource("local");
          writeLocalAll(snapshot.filter((n) => n.id !== id));
          setNotes(deriveLocal());
          return;
        }
        if (!res.ok && res.status !== 404) throw new Error("delete failed");
      } catch {
        setNotes(snapshot);
      }
    },
    [applySource, deriveLocal, readLocalAll, writeLocalAll],
  );

  return {
    notes,
    source,
    loaded,
    refresh,
    addNote,
    setCompleted,
    toggleNote,
    deleteNote,
  };
}
