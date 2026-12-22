"use client";

import { useActionState, useState } from "react";

import {
  deleteNoteAction,
  updateNoteAction,
  type ActionState,
} from "@/app/notes/actions";
import { CollectionSelect } from "@/components/notes/collection-select";
import { NoteTags } from "@/components/notes/note-tags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Collection, Note, Tag } from "@/lib/db";

/** Words are runs of non-whitespace characters, so spaces and line breaks never count. */
function countWords(text: string): number {
  return text.match(/\S+/g)?.length ?? 0;
}

// Render with key={note.id} so the fields reset when another note is selected.
export function NoteEditor({
  note,
  collections,
  allTags,
}: {
  note: Note;
  collections: Collection[];
  allTags: Tag[];
}) {
  // The textarea always uses \n for line breaks. Compare against the saved
  // body with the same line endings (notes saved before the fix may hold \r\n).
  const savedBody = (note.body ?? "").replace(/\r\n?/g, "\n");
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(savedBody);

  const [saveState, saveAction, saving] = useActionState<ActionState, FormData>(
    updateNoteAction,
    {},
  );
  const [deleteState, deleteAction, deleting] = useActionState<
    ActionState,
    FormData
  >(deleteNoteAction, {});

  const hasChanges = title.trim() !== note.title || body !== savedBody;
  const wordCount = countWords(body);
  const error = saveState.error ?? deleteState.error;

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col gap-5 px-6 py-8 md:px-10">
      <div className="flex items-center justify-between gap-4">
        {/* The date is formatted in the server's and then the browser's time zone. */}
        <p className="text-xs text-muted-foreground" suppressHydrationWarning>
          {saving
            ? "Saving..."
            : hasChanges
              ? "Unsaved changes"
              : note.updated_at
                ? `Last updated ${new Date(note.updated_at).toLocaleString()}`
                : null}
        </p>
        <form
          action={deleteAction}
          onSubmit={(event) => {
            if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="id" value={note.id} />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={deleting || saving}
            className="text-destructive hover:text-destructive"
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </form>
      </div>

      <CollectionSelect
        noteId={note.id}
        collectionId={note.collection_id}
        collections={collections}
      />

      <NoteTags noteId={note.id} tags={note.tags} allTags={allTags} />

      <form action={saveAction} className="flex flex-1 flex-col gap-4">
        <input type="hidden" name="id" value={note.id} />
        <label className="sr-only" htmlFor="note-title">
          Title
        </label>
        <Input
          id="note-title"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={500}
          required
          placeholder="Title"
          className="h-auto border-none bg-transparent px-0 text-3xl font-semibold tracking-tight focus-visible:ring-0 md:text-3xl"
        />
        <label className="sr-only" htmlFor="note-body">
          Body
        </label>
        <textarea
          id="note-body"
          name="body"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Start writing..."
          className="min-h-64 flex-1 resize-none border-t bg-transparent px-0 pt-4 text-[15px] leading-7 placeholder:text-muted-foreground focus-visible:outline-none"
        />
        <p className="text-xs tabular-nums text-muted-foreground">
          {wordCount === 1 ? "1 word" : `${wordCount} words`}
        </p>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <Button type="submit" disabled={saving || deleting || !hasChanges}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </div>
  );
}
