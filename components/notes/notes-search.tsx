"use client";

import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Input } from "@/components/ui/input";
import { MAX_QUERY_LENGTH, notesHref, parseNotesUrl } from "@/lib/notes-url";

// Wait this long after the last keystroke before searching.
const DEBOUNCE_MS = 250;

// Searches note titles and bodies while the user types. The text goes into
// the URL (?q=...), the server re-renders the list, and the tag filter in the
// URL still applies.
export function NotesSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";

  const [value, setValue] = useState(urlQuery);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // The URL can change without typing: back button, "Clear filters", or a
  // new note. Then show the URL's text. Ignore the URL catching up with text
  // that was already sent, so a slow response never overwrites newer typing.
  // Adjusting state during render: https://react.dev/learn/you-might-not-need-an-effect
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  const [sentQuery, setSentQuery] = useState(urlQuery);
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    if (urlQuery !== sentQuery) {
      setSentQuery(urlQuery);
      setValue(urlQuery);
    }
  }

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  function search(text: string) {
    const query = text.trim();
    setSentQuery(query);
    // Read the other parameters now, so a note opened meanwhile is kept.
    const current = parseNotesUrl(
      (key) => new URLSearchParams(window.location.search).get(key) ?? undefined,
    );
    startTransition(() => {
      router.replace(notesHref({ ...current, query }), { scroll: false });
    });
  }

  function change(text: string, delay = DEBOUNCE_MS) {
    setValue(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => search(text), delay);
  }

  return (
    <div role="search" className="relative">
      <label htmlFor="notes-search" className="sr-only">
        Search notes
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        id="notes-search"
        type="search"
        value={value}
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value !== "") {
            event.preventDefault();
            change("", 0);
          }
        }}
        maxLength={MAX_QUERY_LENGTH}
        placeholder="Search titles and text"
        autoComplete="off"
        className="pl-9 pr-24 [&::-webkit-search-cancel-button]:hidden"
      />
      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
        {pending && (
          <span className="text-xs text-muted-foreground" aria-live="polite">
            Searching...
          </span>
        )}
        {value !== "" && (
          <button
            type="button"
            onClick={() => change("", 0)}
            aria-label="Clear search"
            className="rounded-sm p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}
