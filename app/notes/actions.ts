"use server";

// Server Actions for the /notes page. They validate input and call lib/db.ts;
// they never talk to Supabase directly.
//
// Server Actions can be called directly with a POST, so each one first checks
// the session with the Supabase Auth server (requireUser redirects to the
// sign-in page if there is none). RLS then limits every query to the user's
// own rows.

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import {
  addTagToNote,
  createCollection,
  createNote,
  DbError,
  deleteNote,
  removeTagFromNote,
  renameCollection,
  setNoteCollection,
  updateNote,
} from "@/lib/db";
import { MAX_COLLECTION_NAME_LENGTH } from "@/lib/limits";

export type ActionState = { error?: string };

const MAX_TITLE_LENGTH = 500;
// The database has no length limit on tag names; this keeps them readable. Keep in step with maxLength in note-tags.tsx.
const MAX_TAG_NAME_LENGTH = 50;

function isValidId(id: number): boolean {
  return Number.isInteger(id) && id > 0;
}

function parseId(value: FormDataEntryValue | null): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** The text to show for an error: only DbError messages are safe to show. */
function message(error: unknown): string {
  if (error instanceof DbError) return error.message;
  console.error(error);
  return "Something went wrong.";
}

export async function createNoteAction(): Promise<ActionState> {
  await requireUser();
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
  await requireUser();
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

/** A trimmed collection name, or an error if it is empty or too long. */
function validateCollectionName(
  rawName: string,
): { name: string } | { error: string } {
  const name = String(rawName ?? "").trim();
  if (name.length === 0) return { error: "The name cannot be empty." };
  if (name.length > MAX_COLLECTION_NAME_LENGTH) {
    return {
      error: `The name can be at most ${MAX_COLLECTION_NAME_LENGTH} characters.`,
    };
  }
  return { name };
}

export async function createCollectionAction(
  rawName: string,
): Promise<ActionState & { id?: number }> {
  await requireUser();
  const checked = validateCollectionName(rawName);
  if ("error" in checked) return { error: checked.error };
  const { name } = checked;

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

export async function renameCollectionAction(
  id: number,
  rawName: string,
): Promise<ActionState> {
  await requireUser();
  if (!isValidId(id)) return { error: "Invalid collection id." };
  const checked = validateCollectionName(rawName);
  if ("error" in checked) return { error: checked.error };

  try {
    await renameCollection(id, checked.name);
  } catch (error) {
    return { error: message(error) };
  }

  // Re-render the page so the sidebar, the editor select and the search
  // results show the new name (and the new sort order).
  refresh();
  return {};
}

/** collectionId null takes the note out of its collection. */
export async function setNoteCollectionAction(
  noteId: number,
  collectionId: number | null,
): Promise<ActionState> {
  await requireUser();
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
  await requireUser();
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
  await requireUser();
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
  await requireUser();
  const id = parseId(formData.get("id"));
  if (id === null) return { error: "Invalid note id." };

  try {
    await deleteNote(id);
  } catch (error) {
    return { error: message(error) };
  }
  redirect("/notes");
}
