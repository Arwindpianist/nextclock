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
// Offsets and pill size scale fluidly with the viewport (see the pill
// classes below) so the notes stay glanceable next to the clock, whose
// digits run at clamp(3rem, min(16.5vw, 44vh), 24rem).
const ZONES = [
  "top-4 left-4 items-start sm:top-6 sm:left-6 lg:top-8 lg:left-8",
  "top-24 right-4 items-end sm:top-28 sm:right-6 lg:top-32 lg:right-8",
  "bottom-4 left-4 items-start sm:bottom-6 sm:left-6 lg:bottom-8 lg:left-8",
  "right-4 bottom-4 items-end sm:right-6 sm:bottom-6 lg:right-8 lg:bottom-8",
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
            "pointer-events-none absolute z-10 flex max-w-[min(46vw,36rem)] flex-col gap-[clamp(0.5rem,1vw,0.875rem)]",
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
                  // Fluid size matched to the clock: ~36px text / ~68px
                  // tall on a 1080p second monitor, floored for small
                  // windows and capped so 4K doesn't get cartoonish.
                  "pointer-events-auto h-auto min-h-[clamp(3.25rem,6vh,4.5rem)] max-w-full justify-start gap-[clamp(0.625rem,1.2vw,1rem)] rounded-2xl px-[clamp(1rem,1.6vw,1.75rem)] py-[clamp(0.625rem,1.1vw,1rem)] text-[clamp(1.125rem,1.9vw,2.5rem)] leading-snug font-medium whitespace-normal opacity-80 shadow-none backdrop-blur-sm transition-all duration-300 hover:opacity-100",
                  isExiting
                    ? "translate-y-1 scale-95 opacity-0"
                    : "animate-in fade-in slide-in-from-bottom-1 duration-500",
                )}
              >
                <Icon
                  data-icon="inline-start"
                  className="size-[clamp(1.5rem,2.2vw,2.5rem)]"
                />
                <span className="min-w-0 text-left break-words line-clamp-2">
                  {note.content}
                </span>
              </Button>
            );
          })}
        </div>
      ))}
    </>
  );
}
