import Link from "next/link";

import type { NoteListItem } from "@/lib/db";
import { cn } from "@/lib/utils";

export function NotesSidebar({
  notes,
  selectedId,
}: {
  notes: NoteListItem[];
  selectedId: number | null;
}) {
  // The "No notes yet" message is shown once, in the main panel.
  if (notes.length === 0) return null;

  return (
    <nav
      aria-label="Notes"
      className="max-h-60 overflow-y-auto p-2 md:max-h-none md:flex-1"
    >
      <ul className="space-y-1">
        {notes.map((note) => {
          const selected = note.id === selectedId;
          return (
            <li key={note.id}>
              <Link
                href={`/notes?note=${note.id}`}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "block truncate rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent",
                  selected && "bg-accent font-medium",
                )}
              >
                {note.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
