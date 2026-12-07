"use server";

// Server Actions for the /notes page. They validate input and call lib/db.ts;
// they never talk to Supabase directly.
//
// No login yet: anyone can call these, which matches the temporary
// "TEMP no-auth" RLS policies. Add auth checks in the authentication lesson.

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import {
  addTagToNote,
  createCollection,
  createNote,
  deleteNote,
  removeTagFromNote,
  setNoteCollection,
  updateNote,
} from "@/lib/db";

export type ActionState = { error?: string };

const MAX_TITLE_LENGTH = 500;
// The database has no length limit on collection names; this keeps the
// sidebar readable. Keep in step with maxLength in new-collection-form.tsx.
const MAX_COLLECTION_NAME_LENGTH = 100;
// Same idea for tag names. Keep in step with maxLength in note-tags.tsx.
const MAX_TAG_NAME_LENGTH = 50;

function isValidId(id: number): boolean {
  return Number.isInteger(id) && id > 0;
}

function parseId(value: FormDataEntryValue | null): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export async function createNoteAction(): Promise<ActionState> {
  let id: number;
  try {
    id = await createNote();
  } catch (error) {
    return { error: message(error) };
  }
  // redirect() throws, so it must stay outside the try/catch.
  redirect(`/notes?note=${id}`);
}

export async function updateNoteAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = parseId(formData.get("id"));
  if (id === null) return { error: "Invalid note id." };

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "");

  if (title.length === 0) return { error: "The title cannot be empty." };
  if (title.length > MAX_TITLE_LENGTH) {
    return { error: `The title can be at most ${MAX_TITLE_LENGTH} characters.` };
  }

  try {
    await updateNote(id, { title, body: body.length > 0 ? body : null });
  } catch (error) {
    return { error: message(error) };
  }

  // Re-render the page so the sidebar shows the new title and order.
  refresh();
  return {};
}

export async function createCollectionAction(
  rawName: string,
): Promise<ActionState & { id?: number }> {
  const name = String(rawName ?? "").trim();
  if (name.length === 0) return { error: "The name cannot be empty." };
  if (name.length > MAX_COLLECTION_NAME_LENGTH) {
    return {
      error: `The name can be at most ${MAX_COLLECTION_NAME_LENGTH} characters.`,
    };
  }

  let id: number;
  try {
    id = await createCollection(name);
  } catch (error) {
    return { error: message(error) };
  }

  // Re-render the page so the sidebar shows the new collection.
  refresh();
  return { id };
}

/** collectionId null takes the note out of its collection. */
export async function setNoteCollectionAction(
  noteId: number,
  collectionId: number | null,
): Promise<ActionState> {
  if (!Number.isInteger(noteId) || noteId <= 0) {
    return { error: "Invalid note id." };
  }
  if (
    collectionId !== null &&
    (!Number.isInteger(collectionId) || collectionId <= 0)
  ) {
    return { error: "Invalid collection id." };
  }

  try {
    await setNoteCollection(noteId, collectionId);
  } catch (error) {
    return { error: message(error) };
  }

  refresh();
  return {};
}

/** Adds a tag by name; creates the tag if it does not exist yet. */
export async function addTagAction(
  noteId: number,
  rawName: string,
): Promise<ActionState> {
  if (!isValidId(noteId)) return { error: "Invalid note id." };

  // Trim and collapse inner whitespace, so "my  tag " and "my tag" are one tag.
  const name = String(rawName ?? "").trim().replace(/\s+/g, " ");
  if (name.length === 0) return { error: "The tag name cannot be empty." };
  if (name.length > MAX_TAG_NAME_LENGTH) {
    return {
      error: `A tag name can be at most ${MAX_TAG_NAME_LENGTH} characters.`,
    };
  }

  try {
    await addTagToNote(noteId, name);
  } catch (error) {
    return { error: message(error) };
  }

  refresh();
  return {};
}

export async function removeTagAction(
  noteId: number,
  tagId: number,
): Promise<ActionState> {
  if (!isValidId(noteId)) return { error: "Invalid note id." };
  if (!isValidId(tagId)) return { error: "Invalid tag id." };

  try {
    await removeTagFromNote(noteId, tagId);
  } catch (error) {
    return { error: message(error) };
  }

  refresh();
  return {};
}

export async function deleteNoteAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = parseId(formData.get("id"));
  if (id === null) return { error: "Invalid note id." };

  try {
    await deleteNote(id);
  } catch (error) {
    return { error: message(error) };
  }
  redirect("/notes");
}
