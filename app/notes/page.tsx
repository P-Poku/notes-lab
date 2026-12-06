import { Suspense } from "react";

import { createClient } from "@/lib/supabase/server";

async function NotesList() {
  const supabase = await createClient();
  const { data: notes, error } = await supabase
    .from("notes")
    .select("id, title, body")
    .order("created_at", { ascending: true });

  if (error) {
    return <p>Could not load notes: {error.message}</p>;
  }

  if (!notes || notes.length === 0) {
    return <p>No notes found.</p>;
  }

  return (
    <ul>
      {notes.map((note) => (
        <li key={note.id}>
          <h2>{note.title}</h2>
          {note.body && <p>{note.body}</p>}
        </li>
      ))}
    </ul>
  );
}

export default function NotesPage() {
  return (
    <main>
      <h1>Notes</h1>
      {/* The Supabase client reads cookies, so the list renders at request time. */}
      <Suspense fallback={<p>Loading notes...</p>}>
        <NotesList />
      </Suspense>
    </main>
  );
}
