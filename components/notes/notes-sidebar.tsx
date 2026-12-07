"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { NewCollectionForm } from "@/components/notes/new-collection-form";
import type { Collection, NoteListItem } from "@/lib/db";
import { cn } from "@/lib/utils";

// Group keys: a collection id, or "none" for notes without a collection.
type GroupKey = number | "none";

type Group = {
  key: GroupKey;
  name: string;
  notes: NoteListItem[];
};

function buildGroups(
  collections: Collection[],
  notes: NoteListItem[],
): Group[] {
  const groups: Group[] = collections.map((collection) => ({
    key: collection.id,
    name: collection.name,
    notes: notes.filter((note) => note.collection_id === collection.id),
  }));

  // A collection_id that matches no loaded collection counts as no collection.
  const ids = new Set(collections.map((collection) => collection.id));
  const uncollected = notes.filter(
    (note) => note.collection_id === null || !ids.has(note.collection_id),
  );
  if (uncollected.length > 0) {
    groups.push({ key: "none", name: "Uncollected", notes: uncollected });
  }
  return groups;
}

// Which groups start open. The selected note's group, if there is one.
// With no note selected, open "Uncollected" (or the only group), so the
// notes are visible on first load instead of hidden in closed groups.
function initialExpanded(
  groups: Group[],
  selectedGroupKey: GroupKey | null,
): Set<GroupKey> {
  if (selectedGroupKey !== null) return new Set<GroupKey>([selectedGroupKey]);
  if (groups.length === 1) return new Set<GroupKey>([groups[0].key]);
  if (groups.some((group) => group.key === "none")) {
    return new Set<GroupKey>(["none"]);
  }
  return new Set<GroupKey>();
}

export function NotesSidebar({
  collections,
  notes,
  selectedId,
}: {
  collections: Collection[];
  notes: NoteListItem[];
  selectedId: number | null;
}) {
  const groups = buildGroups(collections, notes);

  const selectedGroupKey =
    groups.find((g) => g.notes.some((n) => n.id === selectedId))?.key ?? null;

  const [expanded, setExpanded] = useState<Set<GroupKey>>(() =>
    initialExpanded(groups, selectedGroupKey),
  );

  // When the selected note is in a different group (another note was opened,
  // or the note was moved to another collection), expand that group too.
  // Adjusting state during render: https://react.dev/learn/you-might-not-need-an-effect
  const [previousGroupKey, setPreviousGroupKey] = useState(selectedGroupKey);
  if (selectedGroupKey !== previousGroupKey) {
    setPreviousGroupKey(selectedGroupKey);
    if (selectedGroupKey !== null && !expanded.has(selectedGroupKey)) {
      setExpanded(new Set(expanded).add(selectedGroupKey));
    }
  }

  function toggle(key: GroupKey) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function expand(key: GroupKey) {
    setExpanded((previous) => new Set(previous).add(key));
  }

  return (
    <nav
      aria-label="Collections and notes"
      className="max-h-72 overflow-y-auto p-2 md:max-h-none md:flex-1"
    >
      <NewCollectionForm onCreated={expand} />

      {/* The "No notes yet" message is shown once, in the main panel. */}
      <ul className="mt-2 space-y-1">
        {groups.map((group) => {
          const open = expanded.has(group.key);
          const listId = `collection-${group.key}-notes`;
          return (
            <li key={group.key}>
              <button
                type="button"
                onClick={() => toggle(group.key)}
                aria-expanded={open}
                aria-controls={listId}
                className="flex w-full items-center gap-1 rounded-md px-2 py-2 text-left text-sm font-medium transition-colors hover:bg-accent"
              >
                <ChevronRight
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0 text-muted-foreground transition-transform",
                    open && "rotate-90",
                  )}
                />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    group.key === "none" && "italic",
                  )}
                >
                  {group.name}
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {group.notes.length}
                </span>
              </button>

              {open && (
                <div id={listId} className="pl-5">
                  {group.notes.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      This collection has no notes yet. Open a note and choose
                      this collection to add it here.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {group.notes.map((note) => {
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
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
