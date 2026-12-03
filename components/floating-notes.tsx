"use client";

import { useEffect, useRef, useState } from "react";
import { CheckSquare, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NoteItem } from "@/lib/notes";
import { cn } from "@/lib/utils";

const MAX_VISIBLE = 8;
const FADE_MS = 300;

// Corner zones around the perimeter. The top-right zone starts below the
// hover HUD, and every zone hugs an edge, so pills never sit on top of
// the centred clock. On very short viewports the side zones stay put —
// the clock scales down with the window, the corners stay corners.
const ZONES = [
  "top-3 left-3 items-start sm:top-5 sm:left-5",
  "top-16 right-3 items-end sm:top-20 sm:right-5",
  "bottom-3 left-3 items-start sm:bottom-5 sm:left-5",
  "right-3 bottom-3 items-end sm:right-5 sm:bottom-5",
] as const;

/**
 * Ambient active notes floating around the clock's perimeter (at most 8,
 * dealt round-robin into the four corner zones). Clicking a pill fades
 * it out and marks the note completed; polling lives in useNotes, so
 * notes added on another device simply fade in here.
 */
export default function FloatingNotes({
  notes,
  onComplete,
}: {
  notes: NoteItem[];
  onComplete: (id: string) => void | Promise<void>;
}) {
  const [exiting, setExiting] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  const handleClick = (id: string) => {
    if (exiting.has(id)) return;
    // Fade first, then commit: the PATCH fires as the pill disappears.
    setExiting((prev) => new Set(prev).add(id));
    timers.current.push(
      window.setTimeout(() => {
        void onComplete(id);
        setExiting((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }, FADE_MS),
    );
  };

  const visible = notes.slice(0, MAX_VISIBLE);
  const zones: NoteItem[][] = ZONES.map(() => []);
  visible.forEach((note, i) => zones[i % ZONES.length].push(note));

  return (
    <>
      {zones.map((zoneNotes, zoneIndex) => (
        <div
          key={zoneIndex}
          aria-hidden={zoneNotes.length === 0}
          className={cn(
            "pointer-events-none absolute z-10 flex max-w-[min(44vw,15rem)] flex-col gap-2",
            ZONES[zoneIndex],
          )}
        >
          {zoneNotes.map((note) => {
            const isGet = note.category === "get";
            const Icon = isGet ? ShoppingBag : CheckSquare;
            const isExiting = exiting.has(note.id);
            return (
              <Button
                key={note.id}
                type="button"
                variant={isGet ? "outline" : "secondary"}
                size="sm"
                title={`${note.content} — click to complete`}
                aria-label={`Complete note: ${note.content}`}
                onClick={() => handleClick(note.id)}
                className={cn(
                  "pointer-events-auto h-auto max-w-full justify-start py-1.5 whitespace-normal opacity-80 shadow-none backdrop-blur-sm transition-all duration-300 hover:opacity-100",
                  isExiting
                    ? "translate-y-1 scale-95 opacity-0"
                    : "animate-in fade-in slide-in-from-bottom-1 duration-500",
                )}
              >
                <Icon data-icon="inline-start" />
                <span className="min-w-0 truncate">{note.content}</span>
              </Button>
            );
          })}
        </div>
      ))}
    </>
  );
}
