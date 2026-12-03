import type { Metadata } from "next";
import NotesManager from "@/components/notes-manager";
import Starfield from "@/components/starfield";

export const metadata: Metadata = {
  title: "Notes · Minimal Clock",
  description: "Add and manage the notes that float around the clock.",
};

export default function NotesPage() {
  return (
    <div className="bg-background relative min-h-dvh overflow-hidden">
      <Starfield />
      <main>
        <NotesManager />
      </main>
    </div>
  );
}
