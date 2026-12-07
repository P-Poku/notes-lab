"use client";

import { FolderPlus } from "lucide-react";
import { useState, useTransition } from "react";

import { createCollectionAction } from "@/app/notes/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_COLLECTION_NAME_LENGTH } from "@/lib/limits";

// A "New collection" button that opens a small name form. On success the
// action refreshes the page, so the collection appears in the sidebar at once,
// and onCreated lets the sidebar expand it.
export function NewCollectionForm({
  onCreated,
}: {
  onCreated: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close() {
    setOpen(false);
    setName("");
    setError(null);
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await createCollectionAction(name);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.id !== undefined) onCreated(result.id);
      close();
    });
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full justify-start gap-2 text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <FolderPlus aria-hidden className="size-4" />
        New collection
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-md border p-2">
      <label htmlFor="new-collection-name" className="text-xs font-medium">
        Collection name
      </label>
      <Input
        id="new-collection-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
        maxLength={MAX_COLLECTION_NAME_LENGTH}
        required
        autoFocus
        placeholder="e.g. Work"
        className="h-8"
      />
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          type="submit"
          size="sm"
          className="flex-1"
          disabled={pending || name.trim().length === 0}
        >
          {pending ? "Adding..." : "Add"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={close}
          disabled={pending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
