"use client";

import { useState, useTransition } from "react";

import { setNoteCollectionAction } from "@/app/notes/actions";
import type { Collection } from "@/lib/db";

const NONE = "none";

// Saves as soon as the user picks a collection. Render with key={note.id}
// (the editor already is) so the value resets for another note.
export function CollectionSelect({
  noteId,
  collectionId,
  collections,
}: {
  noteId: number;
  collectionId: number | null;
  collections: Collection[];
}) {
  const [value, setValue] = useState(
    collectionId === null ? NONE : String(collectionId),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(next: string) {
    const previous = value;
    setValue(next);
    setError(null);
    startTransition(async () => {
      const result = await setNoteCollectionAction(
        noteId,
        next === NONE ? null : Number(next),
      );
      if (result.error) {
        setValue(previous);
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor="note-collection" className="text-muted-foreground">
        Collection
      </label>
      <select
        id="note-collection"
        value={value}
        onChange={(event) => change(event.target.value)}
        disabled={pending}
        className="h-8 max-w-full rounded-md border border-input bg-transparent px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50 sm:max-w-xs"
      >
        <option value={NONE}>None</option>
        {collections.map((collection) => (
          <option key={collection.id} value={String(collection.id)}>
            {collection.name}
          </option>
        ))}
      </select>
      {pending && <span className="text-xs text-muted-foreground">Saving...</span>}
      {error && (
        <p role="alert" className="w-full text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
