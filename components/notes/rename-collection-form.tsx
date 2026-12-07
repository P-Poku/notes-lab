"use client";

import { useState, useTransition } from "react";

import { renameCollectionAction } from "@/app/notes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Collection } from "@/lib/db";
import { MAX_COLLECTION_NAME_LENGTH } from "@/lib/limits";

// Replaces a collection row in the sidebar while it is being renamed.
// Empty names are blocked here and checked again in the Server Action.
// On success the action refreshes the page, so the new name appears at once.
export function RenameCollectionForm({
  collection,
  onDone,
}: {
  collection: Collection;
  onDone: () => void;
}) {
  const [name, setName] = useState(collection.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = `rename-collection-${collection.id}`;
  const trimmed = name.trim();

  function save() {
    // Nothing changed: just close, without a database call.
    if (trimmed === collection.name) {
      onDone();
      return;
    }
    startTransition(async () => {
      const result = await renameCollectionAction(collection.id, trimmed);
      if (result.error) {
        setError(result.error);
        return;
      }
      onDone();
    });
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="space-y-2 rounded-md border p-2"
    >
      <label htmlFor={inputId} className="text-xs font-medium">
        Rename collection
      </label>
      <Input
        id={inputId}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setError(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !pending) onDone();
        }}
        onFocus={(event) => event.target.select()}
        maxLength={MAX_COLLECTION_NAME_LENGTH}
        required
        autoFocus
        aria-invalid={trimmed.length === 0 || error !== null}
        aria-describedby={`${inputId}-hint`}
        className="h-8"
      />
      <p
        id={`${inputId}-hint`}
        role={error ? "alert" : undefined}
        className={
          error || trimmed.length === 0
            ? "text-xs text-destructive"
            : "sr-only"
        }
      >
        {error ??
          (trimmed.length === 0
            ? "The name cannot be empty."
            : "Press Enter to save or Escape to cancel.")}
      </p>
      <div className="flex gap-2">
        <Button
          type="submit"
          size="sm"
          className="flex-1"
          disabled={pending || trimmed.length === 0}
        >
          {pending ? "Saving..." : "Save"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onDone}
          disabled={pending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
