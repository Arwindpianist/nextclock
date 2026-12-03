"use client";

import { useState, type FormEvent } from "react";
import { CheckSquare, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { NoteCategory } from "@/lib/notes";

/**
 * Quick-add dialog for the clock view (HUD Note button / `N` shortcut):
 * one text field plus a Todo / To Get toggle, Enter to save.
 */
export default function NoteDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (content: string, category: NoteCategory) => Promise<boolean>;
}) {
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<NoteCategory>("todo");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text || saving) return;
    setSaving(true);
    try {
      if (await onAdd(text, category)) {
        setContent("");
        setCategory("todo");
        onOpenChange(false);
      }
    } finally {
      setSaving(false);
    }
  };

  // Fluid scale matched to the clock / floating notes (see
  // floating-notes.tsx): grows with the viewport, floored for small
  // windows and capped on very large monitors.
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-[clamp(1rem,2vw,1.5rem)] p-[clamp(1.25rem,3vw,2.25rem)] sm:max-w-[clamp(28rem,52vw,44rem)]">
        <DialogHeader>
          <DialogTitle className="text-[clamp(1.75rem,3.5vw,2.75rem)]">
            Quick note
          </DialogTitle>
          <DialogDescription className="text-[clamp(1rem,2vw,1.375rem)]">
            It will float around the clock until you click it done.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={submit}
          className="flex flex-col gap-[clamp(0.75rem,1.5vw,1.25rem)]"
        >
          <Input
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="e.g. Take out the bins / Eggs"
            maxLength={500}
            aria-label="Note content"
            className="h-[clamp(3.5rem,6.5vw,5rem)] rounded-xl px-[clamp(1rem,2vw,1.5rem)] text-[clamp(1.25rem,2.6vw,2rem)] md:text-[clamp(1.25rem,2.6vw,2rem)]"
          />
          <div className="flex items-center justify-between gap-[clamp(0.75rem,1.5vw,1.25rem)]">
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
            <Button
              type="submit"
              disabled={!content.trim() || saving}
              className="h-[clamp(3rem,5vw,4rem)] shrink-0 px-[clamp(1.25rem,2.5vw,2rem)] text-[clamp(1.125rem,2.2vw,1.75rem)]"
            >
              Add note
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
