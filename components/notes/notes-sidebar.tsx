"use client";

import { ChevronRight, Pencil } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { NewCollectionForm } from "@/components/notes/new-collection-form";
import { RenameCollectionForm } from "@/components/notes/rename-collection-form";
import type { Collection, NoteListItem, Tag } from "@/lib/db";
import { notesHref, type NotesUrlState } from "@/lib/notes-url";
import { cn } from "@/lib/utils";

function NoteCard({
  note,
  href,
  selected,
  collectionName,
}: {
  note: NoteListItem;
  href: string;
  selected: boolean;
  /** Shown in search results, where notes are not grouped by collection. */
  collectionName?: string;
}) {
  return (
    <Link
      href={href}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "block rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted",
        selected && "bg-accent text-accent-foreground hover:bg-accent",
      )}
    >
      <span className={cn("block truncate", selected && "font-medium")}>
        {note.title}
      </span>
      {collectionName && (
        <span className="block truncate text-xs text-muted-foreground">
          {collectionName}
        </span>
      )}
      {note.tags.length > 0 && (
        <span className="mt-1 flex flex-wrap gap-1">
          {note.tags.map((tag) => (
            <span
              key={tag.id}
              className="max-w-full truncate rounded-full bg-secondary px-2 py-px text-[11px] leading-4 text-secondary-foreground"
            >
              {tag.name}
            </span>
          ))}
        </span>
      )}
    </Link>
  );
}

function quoteList(names: string[]): string {
  return names.map((name) => `"${name}"`).join(", ");
}

/** The message for a search or tag filter that finds nothing. */
function noMatchesText(query: string, tagNames: string[]): string {
  if (query && tagNames.length > 0) {
    return `No notes match "${query}" and have all of these tags: ${quoteList(tagNames)}.`;
  }
  if (query) return `No notes match "${query}".`;
  if (tagNames.length === 1) return `No notes have the tag ${quoteList(tagNames)}.`;
  return `No notes have all of these tags: ${quoteList(tagNames)}.`;
}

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
  urlState,
  selectedTags,
}: {
  collections: Collection[];
  /** The notes to list: all notes, or only the matches when filtering. */
  notes: NoteListItem[];
  urlState: NotesUrlState;
  /** The tags in the active filter, for the "no matches" message. */
  selectedTags: Tag[];
}) {
  const selectedId = urlState.noteId;
  const filtering = urlState.query !== "" || selectedTags.length > 0;
  // Note links keep the search and the tag filter.
  const hrefFor = (noteId: number) => notesHref({ ...urlState, noteId });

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

  // The collection whose name is being edited, if any. One at a time.
  const [renamingId, setRenamingId] = useState<number | null>(null);

  // While searching or filtering: one flat list of matches, so no match is
  // hidden inside a closed collection.
  if (filtering) {
    const collectionNames = new Map(collections.map((c) => [c.id, c.name]));
    const clearHref = notesHref({ noteId: selectedId, query: "", tagIds: [] });
    return (
      <nav
        aria-label="Matching notes"
        className="max-h-72 overflow-y-auto p-2 md:max-h-none md:flex-1"
      >
        <p
          className="px-3 py-2 text-xs text-muted-foreground"
          aria-live="polite"
        >
          {notes.length === 1 ? "1 matching note" : `${notes.length} matching notes`}
        </p>
        {notes.length === 0 ? (
          <div className="px-3 py-2 text-sm">
            <p className="font-medium">No results</p>
            <p className="mt-1 text-muted-foreground">
              {noMatchesText(
                urlState.query,
                selectedTags.map((tag) => tag.name),
              )}
            </p>
            <Link
              href={clearHref}
              className="mt-2 inline-block text-xs underline underline-offset-2 hover:text-foreground"
            >
              Clear search and tag filter
            </Link>
          </div>
        ) : (
          <ul className="space-y-1">
            {notes.map((note) => (
              <li key={note.id}>
                <NoteCard
                  note={note}
                  href={hrefFor(note.id)}
                  selected={note.id === selectedId}
                  collectionName={
                    note.collection_id === null
                      ? undefined
                      : collectionNames.get(note.collection_id)
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </nav>
    );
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
          // "Uncollected" is not a real collection, so it cannot be renamed.
          const collectionId = group.key === "none" ? null : group.key;
          return (
            <li key={group.key}>
              {collectionId !== null && renamingId === collectionId ? (
                <RenameCollectionForm
                  collection={{ id: collectionId, name: group.name }}
                  onDone={() => setRenamingId(null)}
                />
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggle(group.key)}
                    aria-expanded={open}
                    aria-controls={listId}
                    className="flex min-w-0 flex-1 items-center gap-1 rounded-md px-2 py-2 text-left text-sm font-medium transition-colors hover:bg-muted"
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
                        collectionId === null && "italic",
                      )}
                    >
                      {group.name}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {group.notes.length}
                    </span>
                  </button>
                  {collectionId !== null && (
                    // Always visible (not only on hover), so it works on touch screens.
                    <button
                      type="button"
                      onClick={() => setRenamingId(collectionId)}
                      aria-label={`Rename collection ${group.name}`}
                      title="Rename collection"
                      className="flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Pencil aria-hidden className="size-3.5" />
                    </button>
                  )}
                </div>
              )}

              {open && (
                <div id={listId} className="pl-5">
                  {group.notes.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      This collection has no notes yet. Open a note and choose
                      this collection to add it here.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {group.notes.map((note) => (
                        <li key={note.id}>
                          <NoteCard
                            note={note}
                            href={hrefFor(note.id)}
                            selected={note.id === selectedId}
                          />
                        </li>
                      ))}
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
