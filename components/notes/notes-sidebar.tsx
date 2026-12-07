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
  if (notes.length === 0) {
    return (
      <p className="px-4 py-6 text-sm text-muted-foreground">
        No notes yet. Click &quot;New note&quot; to create your first one.
      </p>
    );
  }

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
