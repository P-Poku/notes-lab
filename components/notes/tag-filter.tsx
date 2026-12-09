"use client";

import { useRouter } from "next/navigation";
import { startTransition, useOptimistic } from "react";

import type { TagWithCount } from "@/lib/db";
import { notesHref, parseNotesUrl } from "@/lib/notes-url";
import { cn } from "@/lib/utils";

// Tag chips in the sidebar. Selecting tags shows only notes that have every
// selected tag. The selection lives in the URL (?tags=3,7); the chips update
// at once (optimistic) while the server loads the filtered list.
export function TagFilter({
  tags,
  selectedTagIds,
}: {
  tags: TagWithCount[];
  /** The tag ids in the URL. */
  selectedTagIds: number[];
}) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useOptimistic(selectedTagIds);
  const [pending, setPending] = useOptimistic(false);

  // Tags on no note would always give an empty list; hide them unless selected.
  const shown = tags.filter(
    (tag) => tag.noteCount > 0 || selectedIds.includes(tag.id),
  );

  function select(tagIds: number[]) {
    startTransition(() => {
      setSelectedIds(tagIds);
      setPending(true);
      // Read the URL now, so text typed in the search box meanwhile is kept.
      const current = parseNotesUrl(
        (key) => new URLSearchParams(window.location.search).get(key) ?? undefined,
      );
      router.replace(notesHref({ ...current, tagIds }), { scroll: false });
    });
  }

  function toggle(tagId: number) {
    select(
      selectedIds.includes(tagId)
        ? selectedIds.filter((id) => id !== tagId)
        : [...selectedIds, tagId],
    );
  }

  return (
    <section aria-labelledby="tag-filter-heading" className="border-b p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2
          id="tag-filter-heading"
          className="text-xs font-medium uppercase tracking-wide text-muted-foreground"
        >
          Filter by tags
        </h2>
        {pending ? (
          <span className="text-xs text-muted-foreground" aria-live="polite">
            Filtering...
          </span>
        ) : (
          selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => select([])}
              className="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            >
              Clear
            </button>
          )
        )}
      </div>

      {shown.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No tags yet. Open a note and add tags to filter by them.
        </p>
      ) : (
        <>
          <ul className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto md:max-h-48">
            {shown.map((tag) => {
              const selected = selectedIds.includes(tag.id);
              return (
                <li key={tag.id} className="max-w-full">
                  <button
                    type="button"
                    onClick={() => toggle(tag.id)}
                    aria-pressed={selected}
                    className={cn(
                      "inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background hover:border-primary/40 hover:bg-muted",
                    )}
                  >
                    <span className="truncate">{tag.name}</span>
                    <span
                      className={cn(
                        "tabular-nums",
                        selected
                          ? "text-primary-foreground/80"
                          : "text-muted-foreground",
                      )}
                    >
                      {tag.noteCount}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {selectedIds.length > 1 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Showing notes that have all {selectedIds.length} selected tags.
            </p>
          )}
        </>
      )}
    </section>
  );
}
