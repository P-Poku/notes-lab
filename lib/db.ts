// The only module that reads or writes the database.
// Pages, components and Server Actions call these functions; they never call
// supabase.from() themselves (see CLAUDE.md).
//
// Server-side only: it uses the cookie-aware server client.

import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type Note = Tables<"notes">;
export type NoteListItem = Pick<
  Note,
  "id" | "title" | "updated_at" | "collection_id"
>;
export type Collection = Pick<Tables<"collections">, "id" | "name">;

export const NEW_NOTE_TITLE = "Untitled note";

/** All notes for the sidebar, most recently updated first. */
export async function getNotes(): Promise<NoteListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .select("id, title, updated_at, collection_id")
    .order("updated_at", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false });

  if (error) throw new Error(`Could not load notes: ${error.message}`);
  return data;
}

/** One note, or null if it does not exist. */
export async function getNote(id: number): Promise<Note | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load note ${id}: ${error.message}`);
  return data;
}

/** Creates an "Untitled note" and returns its id. */
export async function createNote(): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .insert({ title: NEW_NOTE_TITLE })
    .select("id")
    .single();

  if (error) throw new Error(`Could not create note: ${error.message}`);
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

  if (error) throw new Error(`Could not save note ${id}: ${error.message}`);
  // RLS hides blocked rows instead of raising an error, so check a row changed.
  if (data.length === 0) throw new Error(`Note ${id} was not found.`);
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
    throw new Error(`Could not move note ${id}: ${error.message}`);
  }
  if (data.length === 0) throw new Error(`Note ${id} was not found.`);
}

/** All collections for the sidebar, sorted by name. */
export async function getCollections(): Promise<Collection[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("collections")
    .select("id, name")
    .order("name", { ascending: true })
    .order("id", { ascending: true });

  if (error) throw new Error(`Could not load collections: ${error.message}`);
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

  if (error) throw new Error(`Could not create collection: ${error.message}`);
  return data.id;
}

export async function deleteNote(id: number): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw new Error(`Could not delete note ${id}: ${error.message}`);
  if (data.length === 0) throw new Error(`Note ${id} was not found.`);
}
