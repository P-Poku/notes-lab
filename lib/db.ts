// The only module that reads or writes the database.
// Pages, components and Server Actions call these functions; they never call
// supabase.from() themselves (see AGENTS.md).
//
// Server-side only: it uses the cookie-aware server client.
//
// Per-user data: RLS limits every query to the signed-in user's own rows, and
// user_id defaults to auth.uid() on insert, so these functions never pass or
// filter by user_id themselves.

import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type Tag = Pick<Tables<"tags">, "id" | "name">;
/** A tag with the number of notes it is on. */
export type TagWithCount = Tag & { noteCount: number };
/**
 * A note as the editor needs it. Only these columns are read, so columns
 * such as user_id never reach the browser; add a column here and in
 * NOTE_COLUMNS when the editor needs it.
 */
export type Note = Pick<
  Tables<"notes">,
  "id" | "title" | "body" | "updated_at" | "collection_id"
> & { tags: Tag[] };
export type NoteListItem = Pick<
  Note,
  "id" | "title" | "updated_at" | "collection_id" | "tags"
>;
export type Collection = Pick<Tables<"collections">, "id" | "name">;

/** Narrows the note list. Both parts are optional and combine with AND. */
export type NoteFilter = {
  /** Text to find in the title or the body, ignoring case. */
  query?: string;
  /** The note must have every one of these tags (not just any of them). */
  tagIds?: number[];
};

export const NEW_NOTE_TITLE = "Untitled note";

// The columns of Note. A literal, so supabase-js can type the result.
const NOTE_COLUMNS = "id, title, body, updated_at, collection_id, tags(id, name)";

// Postgres error codes: https://www.postgresql.org/docs/current/errcodes-appendix.html
const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";
// An insert that an RLS policy's WITH CHECK rejects (e.g. another user's note).
const RLS_VIOLATION = "42501";

/**
 * An error from this module whose message is safe to show to the user.
 * Raw database messages (which name tables, columns and policies) are only
 * logged on the server, never put in a DbError.
 */
export class DbError extends Error {}

/**
 * The text to show the user for any error. Only DbError messages are safe to
 * show; anything else is logged on the server and shown as a generic message.
 */
export function userMessage(error: unknown): string {
  if (error instanceof DbError) return error.message;
  console.error(error);
  return "Something went wrong.";
}

/** Logs a database error on the server and returns a DbError like "Could not load notes." */
function failure(what: string, error: { message: string }): DbError {
  console.error(`${what}:`, error);
  return new DbError(`${what}.`);
}

function byName(a: Tag, b: Tag): number {
  return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
}

/** Escapes LIKE wildcards (%, _) and the escape character itself. */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/**
 * An ilike value for .or() that matches text anywhere in a column.
 * The value goes in double quotes, so commas, dots and parentheses in the
 * search text are not read as filter syntax; \ and " are escaped inside.
 * Note: PostgREST treats * as a wildcard too, so a typed * matches anything.
 */
function containsPattern(text: string): string {
  const pattern = `%${escapeLike(text)}%`;
  return `"${pattern.replace(/[\\"]/g, (char) => `\\${char}`)}"`;
}

/** Ids of the notes that have every one of the given tags. */
async function noteIdsWithAllTags(tagIds: number[]): Promise<number[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("note_tags")
    .select("note_id")
    .in("tag_id", tagIds);

  if (error) throw failure(`Could not filter by tags`, error);

  // Each (note, tag) pair appears once, so a note that has all the tags
  // appears exactly tagIds.length times.
  const counts = new Map<number, number>();
  for (const row of data) {
    counts.set(row.note_id, (counts.get(row.note_id) ?? 0) + 1);
  }
  return [...counts]
    .filter(([, count]) => count === tagIds.length)
    .map(([noteId]) => noteId);
}

/**
 * Notes for the sidebar, most recently updated first, each with its tags.
 * With a filter, only the notes that match it.
 */
export async function getNotes(filter: NoteFilter = {}): Promise<NoteListItem[]> {
  const supabase = await createClient();
  const query = filter.query?.trim() ?? "";
  const tagIds = [...new Set(filter.tagIds ?? [])];

  // tags(...) is read through the note_tags join table.
  let request = supabase
    .from("notes")
    .select("id, title, updated_at, collection_id, tags(id, name)");

  if (tagIds.length > 0) {
    const noteIds = await noteIdsWithAllTags(tagIds);
    if (noteIds.length === 0) return [];
    request = request.in("id", noteIds);
  }

  if (query.length > 0) {
    const pattern = containsPattern(query);
    request = request.or(`title.ilike.${pattern},body.ilike.${pattern}`);
  }

  const { data, error } = await request
    .order("updated_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });

  if (error) throw failure(`Could not load notes`, error);
  return data.map((note) => ({ ...note, tags: [...note.tags].sort(byName) }));
}

/** One note with its tags, or null if it does not exist. */
export async function getNote(id: number): Promise<Note | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .select(NOTE_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw failure(`Could not load note ${id}`, error);
  if (!data) return null;
  return { ...data, tags: [...data.tags].sort(byName) };
}

/** Creates an "Untitled note" and returns its id. */
export async function createNote(): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .insert({ title: NEW_NOTE_TITLE })
    .select("id")
    .single();

  if (error) throw failure(`Could not create note`, error);
  return data.id;
}

/** Saves the title and body. updated_at is set by a database trigger. */
export async function updateNote(
  id: number,
  values: { title: string; body: string | null },
): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .update({ title: values.title, body: values.body })
    .eq("id", id)
    .select("id");

  if (error) throw failure(`Could not save note ${id}`, error);
  // RLS hides blocked rows instead of raising an error, so check a row changed.
  if (data.length === 0) throw new DbError(`Note ${id} was not found.`);
}

/** Puts a note in a collection, or takes it out of one (collectionId null). */
export async function setNoteCollection(
  id: number,
  collectionId: number | null,
): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .update({ collection_id: collectionId })
    .eq("id", id)
    .select("id");

  if (error) {
    throw failure(`Could not move note ${id}`, error);
  }
  if (data.length === 0) throw new DbError(`Note ${id} was not found.`);
}

/** All collections for the sidebar, sorted by name. */
export async function getCollections(): Promise<Collection[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collections")
    .select("id, name")
    .order("name", { ascending: true })
    .order("id", { ascending: true });

  if (error) throw failure(`Could not load collections`, error);
  return data;
}

/** Creates a collection and returns its id. */
export async function createCollection(name: string): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collections")
    .insert({ name })
    .select("id")
    .single();

  if (error) throw failure(`Could not create collection`, error);
  return data.id;
}

/** Renames a collection. The name must already be trimmed and validated. */
export async function renameCollection(id: number, name: string): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collections")
    .update({ name })
    .eq("id", id)
    .select("id");

  if (error) {
    throw failure(`Could not rename collection ${id}`, error);
  }
  // RLS hides blocked rows instead of raising an error, so check a row changed.
  if (data.length === 0) throw new DbError(`Collection ${id} was not found.`);
}

/** All tags, sorted by name, each with the number of notes it is on. */
export async function getTags(): Promise<TagWithCount[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tags")
    .select("id, name, note_tags(count)");

  if (error) throw failure(`Could not load tags`, error);
  return data
    .map((tag) => ({
      id: tag.id,
      name: tag.name,
      noteCount: tag.note_tags[0]?.count ?? 0,
    }))
    .sort(byName);
}

/**
 * The tag with this name, ignoring case, or a new tag if there is none.
 * The name must already be trimmed and validated.
 */
async function findOrCreateTag(name: string): Promise<Tag> {
  const supabase = await createClient();
  const wanted = name.toLowerCase();

  // ilike without wildcards compares ignoring case. PostgREST also treats *
  // as a wildcard, so compare the names exactly here as well.
  const { data: matches, error: findError } = await supabase
    .from("tags")
    .select("id, name")
    .ilike("name", escapeLike(name))
    .order("id", { ascending: true });

  if (findError) throw failure(`Could not look up tag`, findError);
  const existing = matches.find((tag) => tag.name.toLowerCase() === wanted);
  if (existing) return existing;

  const { data, error } = await supabase
    .from("tags")
    .insert({ name })
    .select("id, name")
    .single();

  if (!error) return data;

  // Someone created the same name in the meantime: use that tag.
  if (error.code === UNIQUE_VIOLATION) {
    const { data: created, error: retryError } = await supabase
      .from("tags")
      .select("id, name")
      .eq("name", name)
      .single();
    if (!retryError) return created;
  }
  throw failure(`Could not create tag`, error);
}

/**
 * Adds a tag to a note by name. Creates the tag if no tag has this name
 * (ignoring case). Adding a tag the note already has does nothing.
 */
export async function addTagToNote(noteId: number, name: string): Promise<Tag> {
  // Check the note first, so a note the user cannot see does not leave a new
  // tag behind. RLS still blocks the link below if this check is ever skipped.
  if (!(await getNote(noteId))) {
    throw new DbError(`Note ${noteId} was not found.`);
  }
  const tag = await findOrCreateTag(name);

  const supabase = await createClient();
  const { error } = await supabase
    .from("note_tags")
    .insert({ note_id: noteId, tag_id: tag.id });

  if (error?.code === FOREIGN_KEY_VIOLATION || error?.code === RLS_VIOLATION) {
    throw new DbError(`Note ${noteId} was not found.`);
  }
  if (error && error.code !== UNIQUE_VIOLATION) {
    throw failure(`Could not add tag`, error);
  }
  return tag;
}

/**
 * Removes a tag from a note. The tag itself is kept (it stays available as a
 * suggestion). Removing a tag the note does not have does nothing.
 */
export async function removeTagFromNote(
  noteId: number,
  tagId: number,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("note_tags")
    .delete()
    .eq("note_id", noteId)
    .eq("tag_id", tagId);

  if (error) throw failure(`Could not remove tag`, error);
}

export async function deleteNote(id: number): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw failure(`Could not delete note ${id}`, error);
  if (data.length === 0) throw new DbError(`Note ${id} was not found.`);
}
