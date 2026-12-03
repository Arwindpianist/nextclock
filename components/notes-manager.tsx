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
  const className = "size-[clamp(1.5rem,2.6vw,2.25rem)]";
  return category === "get" ? (
    <ShoppingBag data-icon="inline-start" className={className} />
  ) : (
    <CheckSquare data-icon="inline-start" className={className} />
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
    <li className="flex items-center gap-[clamp(0.5rem,1.5vw,1rem)]">
      <Button
        type="button"
        variant="ghost"
        aria-label={
          note.completed
            ? `Restore note: ${note.content}`
            : `Complete note: ${note.content}`
        }
        onClick={() => onToggle(note.id)}
        className="h-auto min-h-[clamp(3.5rem,6.5vw,5rem)] min-w-0 flex-1 justify-start gap-[clamp(0.625rem,1.2vw,1rem)] px-[clamp(0.875rem,2vw,1.5rem)] py-[clamp(0.625rem,1.2vw,1rem)] text-left text-[clamp(1.25rem,2.6vw,2.125rem)] leading-snug whitespace-normal"
      >
        {note.completed ? (
          <RotateCcw
            data-icon="inline-start"
            className="size-[clamp(1.5rem,2.6vw,2.25rem)]"
          />
        ) : (
          <Square
            data-icon="inline-start"
            className="size-[clamp(1.5rem,2.6vw,2.25rem)]"
          />
        )}
        <span
          className={cn(
            "min-w-0 break-words",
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
        size="icon-lg"
        aria-label={`Delete note: ${note.content}`}
        onClick={() => onDelete(note.id)}
        className="size-[clamp(2.75rem,4.5vw,4rem)] shrink-0"
      >
        <Trash2
          data-icon="inline-start"
          className="size-[clamp(1.375rem,2.4vw,2rem)]"
        />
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

  // Fluid scale matched to the clock (whose digits run at
  // clamp(3rem, min(16.5vw, 44vh), 24rem)): everything here grows with
  // the viewport via clamp(), floored so a phone stays usable and capped
  // so a 4K monitor doesn't get cartoonish.
  return (
    <div className="relative z-10 mx-auto flex w-full max-w-[clamp(42rem,84vw,84rem)] flex-col gap-[clamp(1.75rem,3.5vw,3rem)] px-[clamp(1rem,4vw,3.5rem)] py-[clamp(1.5rem,5vh,4rem)]">
      <header className="flex items-center justify-between gap-[clamp(0.75rem,2vw,1.5rem)]">
        <h1 className="font-metal text-[clamp(3.5rem,8vw,7rem)] leading-none tracking-wide">
          Notes
        </h1>
        <Button
          variant="outline"
          size="lg"
          nativeButton={false}
          render={<Link href="/" aria-label="Back to clock view" />}
          className="h-[clamp(3rem,4.5vw,4rem)] shrink-0 px-[clamp(1rem,2vw,1.75rem)] text-[clamp(1.0625rem,1.9vw,1.5rem)]"
        >
          <Clock
            data-icon="inline-start"
            className="size-[clamp(1.375rem,2.2vw,1.875rem)]"
          />
          Clock view
        </Button>
      </header>

      <form
        onSubmit={submit}
        className="flex flex-col gap-[clamp(0.75rem,1.5vw,1.25rem)]"
      >
        <div className="flex gap-[clamp(0.75rem,1.5vw,1.25rem)]">
          <Input
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Add a note… (Enter to save)"
            maxLength={500}
            aria-label="New note"
            className="h-[clamp(3.5rem,6.5vw,5rem)] flex-1 rounded-xl px-[clamp(1rem,2vw,1.5rem)] text-[clamp(1.25rem,2.6vw,2rem)] md:text-[clamp(1.25rem,2.6vw,2rem)]"
          />
          <Button
            type="submit"
            disabled={!content.trim() || saving}
            className="h-[clamp(3.5rem,6.5vw,5rem)] shrink-0 px-[clamp(1.25rem,2.5vw,2rem)] text-[clamp(1.25rem,2.6vw,2rem)]"
          >
            <Plus
              data-icon="inline-start"
              className="size-[clamp(1.5rem,2.6vw,2.25rem)]"
            />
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
          size="lg"
          aria-label="Note category"
        >
          <ToggleGroupItem
            value="todo"
            aria-label="Todo"
            className="h-[clamp(3rem,5vw,4rem)] px-[clamp(1rem,2.2vw,1.75rem)] text-[clamp(1.125rem,2.2vw,1.75rem)]"
          >
            <CheckSquare
              data-icon="inline-start"
              className="size-[clamp(1.375rem,2.4vw,2rem)]"
            />
            Todo
          </ToggleGroupItem>
          <ToggleGroupItem
            value="get"
            aria-label="To get"
            className="h-[clamp(3rem,5vw,4rem)] px-[clamp(1rem,2.2vw,1.75rem)] text-[clamp(1.125rem,2.2vw,1.75rem)]"
          >
            <ShoppingBag
              data-icon="inline-start"
              className="size-[clamp(1.375rem,2.4vw,2rem)]"
            />
            To Get
          </ToggleGroupItem>
        </ToggleGroup>
      </form>

      <section
        aria-label="Active notes"
        className="flex flex-col gap-[clamp(0.5rem,1.2vw,1rem)]"
      >
        {active.length === 0 ? (
          <p className="text-muted-foreground text-[clamp(1.125rem,2.2vw,1.625rem)]">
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
                size="lg"
                aria-label="Toggle completed notes"
                className="h-[clamp(3rem,5vw,4rem)] px-[clamp(1rem,2.2vw,1.75rem)] text-[clamp(1.125rem,2.2vw,1.75rem)]"
              />
            }
          >
            <ChevronDown
              data-icon="inline-start"
              className={cn(
                "size-[clamp(1.375rem,2.4vw,2rem)] transition-transform duration-300",
                completedOpen && "rotate-180",
              )}
            />
            Completed ({completed.length})
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="flex flex-col pt-[clamp(0.5rem,1.2vw,1rem)]">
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
        <p className="text-muted-foreground text-[clamp(0.9375rem,1.8vw,1.25rem)]">
          Saving on this device only (database not configured here).
        </p>
      )}
    </div>
  );
}
