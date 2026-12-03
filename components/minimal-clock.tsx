"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CalendarDays, Maximize, Minimize, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import FloatingNotes from "@/components/floating-notes";
import NoteDialog from "@/components/note-dialog";
import { useNotes } from "@/components/use-notes";
import { cn } from "@/lib/utils";

const SECONDS_KEY = "nextclock:show-seconds";
const DATE_KEY = "nextclock:show-date";
const HUD_HIDE_DELAY = 2000;

const pad = (n: number) => String(n).padStart(2, "0");

// Preferences are read lazily on the client. On the server (and for the
// gated pre-mount render below) the defaults apply, so hydration always
// matches even when a stored preference differs.
function readStoredBool(key: string, fallback: boolean): boolean {
  if (typeof window === "undefined") return fallback;
  try {
    const v = window.localStorage.getItem(key);
    return v === null ? fallback : v === "true";
  } catch {
    return fallback;
  }
}

function HudButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={pressed ? "secondary" : "ghost"}
            size="icon-sm"
            aria-label={label}
            aria-pressed={pressed}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

export default function MinimalClock() {
  // `now` stays null until mount so server and first client render agree
  // exactly (fixed placeholder slots) — no hydration mismatch, no flicker.
  const [now, setNow] = useState<Date | null>(null);
  const [showSeconds, setShowSeconds] = useState<boolean>(() =>
    readStoredBool(SECONDS_KEY, true),
  );
  const [showDate, setShowDate] = useState<boolean>(() =>
    readStoredBool(DATE_KEY, true),
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [noteDialogOpen, setNoteDialogOpen] = useState(false);
  const notesApi = useNotes({ scope: "active", poll: true });
  const [hudVisible, setHudVisible] = useState(true);
  const hideTimer = useRef<number | undefined>(undefined);
  // `mounted` is derived from the first tick: before it, layout-affecting
  // preferences are gated to their defaults (see below).
  const mounted = now !== null;

  // ---- clock ticking: aligned to the next whole second ----
  useEffect(() => {
    let timeout: number;
    const schedule = (delay: number) => {
      timeout = window.setTimeout(() => {
        const t = new Date();
        setNow(t);
        schedule(1000 - t.getMilliseconds() + 25);
      }, delay);
    };
    schedule(0); // first tick lands in a timer callback, after hydration
    return () => window.clearTimeout(timeout);
  }, []);

  // ---- persistence (only after the first tick, i.e. post-hydration) ----
  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(SECONDS_KEY, String(showSeconds));
    } catch {}
  }, [mounted, showSeconds]);

  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(DATE_KEY, String(showDate));
    } catch {}
  }, [mounted, showDate]);

  // ---- dynamic tab title: HH:MM, readable in a tiny tab strip ----
  useEffect(() => {
    if (!now) return;
    document.title = `${pad(now.getHours())}:${pad(now.getMinutes())} · Minimal Clock`;
  }, [now]);

  // ---- fullscreen state follows the browser (Esc exits natively) ----
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  }, []);

  // F toggles fullscreen, N opens quick-add — both ignored while typing
  // in an input (e.g. the note dialog) and alongside browser/OS shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "f") toggleFullscreen();
      if (key === "n") setNoteDialogOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleFullscreen]);

  // ---- auto-hiding HUD: reveal on activity, fade after 2s idle ----
  const revealHud = useCallback(() => {
    setHudVisible(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(
      () => setHudVisible(false),
      HUD_HIDE_DELAY,
    );
  }, []);

  useEffect(() => {
    hideTimer.current = window.setTimeout(
      () => setHudVisible(false),
      HUD_HIDE_DELAY,
    );
    return () => window.clearTimeout(hideTimer.current);
  }, []);

  // Layout-affecting preferences are gated to their defaults until the
  // first tick, so a stored preference can never cause a hydration
  // mismatch; they take effect in the same render that fades the clock in.
  const secondsForLayout = mounted ? showSeconds : true;
  const dateForLayout = mounted ? showDate : true;

  const timeText = now
    ? `${pad(now.getHours())}:${pad(now.getMinutes())}${
        showSeconds ? `:${pad(now.getSeconds())}` : ""
      }`
    : "00:00:00";

  const dateText = now
    ? now.toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "";

  return (
    <div
      className="relative flex min-h-dvh flex-1 flex-col"
      onMouseMove={revealHud}
      onTouchStart={revealHud}
    >
      {/* Clock */}
      <main className="flex flex-1 flex-col items-center justify-center px-4">
        <div
          role="timer"
          aria-label={now ? `Current time ${timeText}` : "Loading clock"}
          className={cn(
            "text-center transition-opacity duration-700 ease-out",
            mounted && now ? "opacity-100" : "opacity-0",
          )}
        >
          <div
            className="font-metal text-foreground flex items-baseline justify-center leading-none tabular-nums transition-[font-size] duration-500 ease-out select-none"
            style={{
              fontSize: secondsForLayout
                ? "clamp(3rem, min(16.5vw, 44vh), 24rem)"
                : "clamp(3rem, min(23vw, 56vh), 30rem)",
            }}
          >
            {timeText.split("").map((char, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={cn(
                  "inline-block text-center",
                  char === ":" ? "w-[0.45ch]" : "w-[1ch]",
                )}
              >
                {char}
              </span>
            ))}
          </div>

          {/* Date line: collapses/fades smoothly, persisted preference. */}
          <div
            className={cn(
              "grid transition-all duration-500 ease-out",
              dateForLayout
                ? "mt-[0.22em] grid-rows-[1fr] opacity-100"
                : "mt-0 grid-rows-[0fr] opacity-0",
            )}
          >
            <div className="overflow-hidden">
              <p className="text-muted-foreground text-[clamp(0.8rem,2vw,1.35rem)] font-light tracking-[0.18em] uppercase select-none">
                {dateText || " "}
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Ambient notes around the perimeter (never over the clock). */}
      <FloatingNotes
        notes={notesApi.notes}
        onComplete={(id) => notesApi.setCompleted(id, true)}
      />

      {/* Auto-hiding HUD: clock controls + quick note, top-right. */}
      <div
        onMouseEnter={() => {
          window.clearTimeout(hideTimer.current);
          setHudVisible(true);
        }}
        onMouseLeave={revealHud}
        onFocus={revealHud}
        className={cn(
          "absolute top-4 right-4 flex gap-1 transition-all duration-500 ease-out",
          hudVisible
            ? "pointer-events-auto translate-y-0 scale-100 opacity-70 hover:opacity-100"
            : "pointer-events-none -translate-y-1 scale-95 opacity-0",
        )}
      >
        <HudButton
          label="Toggle seconds (SS)"
          pressed={secondsForLayout}
          onClick={() => setShowSeconds((v) => !v)}
        >
          <span className="text-[10px] leading-none font-semibold tracking-widest">
            SS
          </span>
        </HudButton>
        <HudButton
          label="Toggle date"
          pressed={dateForLayout}
          onClick={() => setShowDate((v) => !v)}
        >
          <CalendarDays data-icon="inline-start" />
        </HudButton>
        <HudButton
          label="Add note (N)"
          onClick={() => setNoteDialogOpen(true)}
        >
          <StickyNote data-icon="inline-start" />
        </HudButton>
        <HudButton
          label={isFullscreen ? "Exit fullscreen (F)" : "Enter fullscreen (F)"}
          onClick={toggleFullscreen}
        >
          {isFullscreen ? (
            <Minimize data-icon="inline-start" />
          ) : (
            <Maximize data-icon="inline-start" />
          )}
        </HudButton>
      </div>

      <NoteDialog
        open={noteDialogOpen}
        onOpenChange={setNoteDialogOpen}
        onAdd={notesApi.addNote}
      />
    </div>
  );
}
