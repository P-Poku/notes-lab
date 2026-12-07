"use client";

import { X } from "lucide-react";
import { useOptimistic, useState, useTransition, type SubmitEvent } from "react";

import { addTagAction, removeTagAction } from "@/app/notes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Tag } from "@/lib/db";

// Keep in step with MAX_TAG_NAME_LENGTH in app/notes/actions.ts.
const MAX_TAG_NAME_LENGTH = 50;

// A tag added optimistically has no id yet, so it gets a temporary negative one.
type Change = { type: "add"; tag: Tag } | { type: "remove"; id: number };

function applyChange(tags: Tag[], change: Change): Tag[] {
  if (change.type === "remove") return tags.filter((tag) => tag.id !== change.id);
  return [...tags, change.tag];
}

function sameName(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

// Adds and removes tags on one note. Changes save at once. Render inside the
// editor (keyed by note id) so the input resets for another note.
export function NoteTags({
  noteId,
  tags,
  allTags,
}: {
  noteId: number;
  tags: Tag[];
  /** Every existing tag, offered as suggestions. */
  allTags: Tag[];
}) {
  const [shownTags, applyOptimistic] = useOptimistic(tags, applyChange);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const suggestions = allTags.filter(
    (tag) => !shownTags.some((shown) => sameName(shown.name, tag.name)),
  );
  const listId = `note-${noteId}-tag-suggestions`;

  function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim().replace(/\s+/g, " ");
    if (trimmed.length === 0) return;

    setName("");
    setError(null);
    // Already on the note: nothing to save.
    if (shownTags.some((tag) => sameName(tag.name, trimmed))) return;

    const temporaryTag = { id: -Date.now(), name: trimmed };
    startTransition(async () => {
      applyOptimistic({ type: "add", tag: temporaryTag });
      const result = await addTagAction(noteId, trimmed);
      if (result.error) setError(result.error);
    });
  }

  function remove(tag: Tag) {
    setError(null);
    startTransition(async () => {
      applyOptimistic({ type: "remove", id: tag.id });
      const result = await removeTagAction(noteId, tag.id);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span id={`note-${noteId}-tags-label`} className="text-muted-foreground">
          Tags
        </span>
        {shownTags.length === 0 ? (
          <span className="text-xs text-muted-foreground">No tags yet.</span>
        ) : (
          <ul
            aria-labelledby={`note-${noteId}-tags-label`}
            className="flex flex-wrap gap-1.5"
          >
            {shownTags.map((tag) => {
              const saving = tag.id < 0;
              return (
                <li
                  key={tag.id}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border bg-secondary py-0.5 pl-2.5 pr-1 text-xs text-secondary-foreground"
                >
                  <span className="truncate">{tag.name}</span>
                  <button
                    type="button"
                    onClick={() => remove(tag)}
                    disabled={saving}
                    aria-label={`Remove tag ${tag.name}`}
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
                  >
                    <X aria-hidden className="size-3" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {pending && <span className="text-xs text-muted-foreground">Saving...</span>}
      </div>

      <form onSubmit={add} className="flex max-w-sm gap-2">
        <label htmlFor={`note-${noteId}-new-tag`} className="sr-only">
          Add a tag
        </label>
        <Input
          id={`note-${noteId}-new-tag`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          list={listId}
          maxLength={MAX_TAG_NAME_LENGTH}
          placeholder="Add a tag"
          autoComplete="off"
          className="h-8"
        />
        <datalist id={listId}>
          {suggestions.map((tag) => (
            <option key={tag.id} value={tag.name} />
          ))}
        </datalist>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={name.trim().length === 0}
        >
          Add
        </Button>
      </form>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
