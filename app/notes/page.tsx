import { Suspense } from "react";

import { NewNoteButton } from "@/components/notes/new-note-button";
import { NoteEditor } from "@/components/notes/note-editor";
import { NotesSidebar } from "@/components/notes/notes-sidebar";
import { getCollections, getNote, getNotes, type Collection } from "@/lib/db";

// The selected note is in the query string (/notes?note=12), not in the path,
// because the proxy only allows the exact path /notes without login.
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function parseNoteId(value: string | string[] | undefined): number | null {
  const id = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error.";
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="max-w-sm text-center">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}

async function Workspace({
  noteId,
  collections,
}: {
  noteId: number | null;
  collections: Collection[];
}) {
  if (noteId === null) {
    return (
      <Message
        title="No note selected"
        text={'Choose a note on the left, or click "New note" to start one.'}
      />
    );
  }

  let note;
  try {
    note = await getNote(noteId);
  } catch (error) {
    return (
      <Message
        title="Could not load note"
        text={error instanceof Error ? error.message : "Unknown error."}
      />
    );
  }

  if (!note) {
    return (
      <Message
        title="Note not found"
        text="This note does not exist. It may have been deleted."
      />
    );
  }

  return <NoteEditor key={note.id} note={note} collections={collections} />;
}

// Reads the request (cookies and search params), so it renders inside Suspense.
async function NotesView({ searchParams }: { searchParams: SearchParams }) {
  const noteId = parseNoteId((await searchParams).note);

  // Load both at once, but handle failures separately: the notes are
  // required, the collections are not. If only the collections fail, the
  // notes still show (all under "Uncollected") with a short warning.
  const [notesResult, collectionsResult] = await Promise.allSettled([
    getNotes(),
    getCollections(),
  ]);

  if (notesResult.status === "rejected") {
    return (
      <Message
        title="Could not load notes"
        text={errorText(notesResult.reason)}
      />
    );
  }
  const notes = notesResult.value;
  const collections =
    collectionsResult.status === "fulfilled" ? collectionsResult.value : [];
  const collectionsError =
    collectionsResult.status === "rejected"
      ? errorText(collectionsResult.reason)
      : null;

  return (
    <>
      <aside className="flex w-full flex-col border-b md:w-72 md:shrink-0 md:border-b-0 md:border-r">
        <div className="space-y-3 border-b p-4">
          <h1 className="text-lg font-semibold">Notes</h1>
          <NewNoteButton />
        </div>
        {collectionsError && (
          <p role="alert" className="border-b p-4 text-xs text-destructive">
            Could not load collections: {collectionsError}
          </p>
        )}
        <NotesSidebar
          collections={collections}
          notes={notes}
          selectedId={noteId}
        />
      </aside>
      <main className="w-full min-w-0 flex-1 md:overflow-y-auto">
        {notes.length === 0 ? (
          <Message
            title="No notes yet"
            text={'Click "New note" to create your first note.'}
          />
        ) : (
          <Workspace noteId={noteId} collections={collections} />
        )}
      </main>
    </>
  );
}

export default function NotesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Small screens: sidebar above the workspace. md and up: side by side.
  return (
    <div className="flex min-h-screen flex-col md:h-screen md:flex-row">
      <Suspense
        fallback={<p className="p-6 text-sm text-muted-foreground">Loading notes...</p>}
      >
        <NotesView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
