"use server";

// Server Actions for the /notes page. They validate input and call lib/db.ts;
// they never talk to Supabase directly.
//
// No login yet: anyone can call these, which matches the temporary
// "TEMP no-auth" RLS policies. Add auth checks in the authentication lesson.

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { createNote, deleteNote, updateNote } from "@/lib/db";

export type ActionState = { error?: string };

const MAX_TITLE_LENGTH = 500;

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
