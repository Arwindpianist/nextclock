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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Quick note</DialogTitle>
          <DialogDescription>
            It will float around the clock until you click it done.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Input
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="e.g. Take out the bins / Eggs"
            maxLength={500}
            aria-label="Note content"
          />
          <div className="flex items-center justify-between gap-2">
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
            <Button type="submit" disabled={!content.trim() || saving}>
              Add note
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
