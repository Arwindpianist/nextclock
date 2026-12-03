"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckSquare,
  ChevronDown,
  Clock,
  Plus,
  RotateCcw,
  ShoppingBag,
  Square,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useNotes } from "@/components/use-notes";
import type { NoteCategory, NoteItem } from "@/lib/notes";
import { cn } from "@/lib/utils";

function CategoryIcon({ category }: { category: NoteCategory }) {
  return category === "get" ? (
    <ShoppingBag data-icon="inline-start" />
  ) : (
    <CheckSquare data-icon="inline-start" />
  );
}

function NoteRow({
  note,
  onToggle,
  onDelete,
}: {
  note: NoteItem;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <li className="flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        aria-label={
          note.completed
            ? `Restore note: ${note.content}`
            : `Complete note: ${note.content}`
        }
        onClick={() => onToggle(note.id)}
        className="min-w-0 flex-1 justify-start"
      >
        {note.completed ? (
          <RotateCcw data-icon="inline-start" />
        ) : (
          <Square data-icon="inline-start" />
        )}
        <span
          className={cn(
            "min-w-0 truncate",
            note.completed && "text-muted-foreground line-through",
          )}
        >
          {note.content}
        </span>
      </Button>
      <span className="text-muted-foreground flex shrink-0 items-center">
        <CategoryIcon category={note.category} />
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Delete note: ${note.content}`}
        onClick={() => onDelete(note.id)}
      >
        <Trash2 data-icon="inline-start" />
      </Button>
    </li>
  );
}

/**
 * Companion notes manager for a phone / primary monitor: quick-add bar,
 * active list, and a collapsible recently-completed section. Shares the
 * same Neon-backed store (or localStorage fallback) as the clock.
 */
export default function NotesManager() {
  const { notes, source, addNote, toggleNote, deleteNote } = useNotes({
    scope: "all",
    poll: true,
  });
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<NoteCategory>("todo");
  const [completedOpen, setCompletedOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const active = notes.filter((n) => !n.completed);
  const completed = notes.filter((n) => n.completed);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text || saving) return;
    setSaving(true);
    try {
      if (await addNote(text, category)) setContent("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-6 sm:py-10">
      <header className="flex items-center justify-between gap-2">
        <h1 className="font-metal text-3xl tracking-wide">Notes</h1>
        <Button
          variant="outline"
          size="sm"
          render={<Link href="/" aria-label="Back to clock view" />}
        >
          <Clock data-icon="inline-start" />
          Clock view
        </Button>
      </header>

      <form onSubmit={submit} className="flex flex-col gap-2">
        <div className="flex gap-2">
          <Input
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Add a note… (Enter to save)"
            maxLength={500}
            aria-label="New note"
            className="flex-1"
          />
          <Button type="submit" disabled={!content.trim() || saving}>
            <Plus data-icon="inline-start" />
            Add
          </Button>
        </div>
        <ToggleGroup
          multiple={false}
          value={[category]}
          onValueChange={(value) => {
            const next = value[0];
            if (next === "todo" || next === "get") setCategory(next);
          }}
          variant="outline"
          size="sm"
          aria-label="Note category"
        >
          <ToggleGroupItem value="todo" aria-label="Todo">
            <CheckSquare data-icon="inline-start" />
            Todo
          </ToggleGroupItem>
          <ToggleGroupItem value="get" aria-label="To get">
            <ShoppingBag data-icon="inline-start" />
            To Get
          </ToggleGroupItem>
        </ToggleGroup>
      </form>

      <section aria-label="Active notes" className="flex flex-col gap-1">
        {active.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Nothing here. Add a note above — it will float around the clock.
          </p>
        ) : (
          <ul className="flex flex-col">
            {active.map((note) => (
              <NoteRow
                key={note.id}
                note={note}
                onToggle={toggleNote}
                onDelete={deleteNote}
              />
            ))}
          </ul>
        )}
      </section>

      {completed.length > 0 && (
        <Collapsible open={completedOpen} onOpenChange={setCompletedOpen}>
          <CollapsibleTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Toggle completed notes"
              />
            }
          >
            <ChevronDown
              data-icon="inline-start"
              className={cn(
                "transition-transform duration-300",
                completedOpen && "rotate-180",
              )}
            />
            Completed ({completed.length})
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="flex flex-col pt-1">
              {completed.map((note) => (
                <NoteRow
                  key={note.id}
                  note={note}
                  onToggle={toggleNote}
                  onDelete={deleteNote}
                />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}

      {source === "local" && (
        <p className="text-muted-foreground text-xs">
          Saving on this device only (database not configured here).
        </p>
      )}
    </div>
  );
}
