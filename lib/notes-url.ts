// Reads and builds /notes URLs. The page state lives in the query string:
//   note  the selected note id          /notes?note=12
//   q     the search text               /notes?q=milk
//   tags  selected tag ids, comma list  /notes?tags=3,7
// Everything stays on the exact path /notes, which the proxy allows without
// login. Safe to use in server and browser code (no database access).

export type NotesUrlState = {
  noteId: number | null;
  query: string;
  tagIds: number[];
};

/** Longer search text is cut to this length. */
export const MAX_QUERY_LENGTH = 200;

function parseId(value: string | undefined): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Reads the state from the query string. `get` returns a parameter's first
 * value, e.g. (key) => searchParams.get(key) ?? undefined.
 */
export function parseNotesUrl(
  get: (key: string) => string | undefined,
): NotesUrlState {
  const tagIds = (get("tags") ?? "")
    .split(",")
    .map((part) => parseId(part.trim()))
    .filter((id): id is number => id !== null);

  return {
    noteId: parseId(get("note")),
    query: (get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    tagIds: [...new Set(tagIds)].sort((a, b) => a - b),
  };
}

/** Builds a /notes URL. Empty parts are left out. */
export function notesHref(state: NotesUrlState): string {
  const params = new URLSearchParams();
  if (state.noteId !== null) params.set("note", String(state.noteId));
  const query = state.query.trim();
  if (query.length > 0) params.set("q", query);
  if (state.tagIds.length > 0) {
    const ids = [...new Set(state.tagIds)].sort((a, b) => a - b);
    params.set("tags", ids.join(","));
  }
  const search = params.toString();
  return search ? `/notes?${search}` : "/notes";
}
