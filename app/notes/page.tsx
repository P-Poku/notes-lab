import { Suspense } from "react";

import { LogoutButton } from "@/components/logout-button";
import { NewNoteButton } from "@/components/notes/new-note-button";
import { NoteEditor } from "@/components/notes/note-editor";
import { NotesSearch } from "@/components/notes/notes-search";
import { NotesSidebar } from "@/components/notes/notes-sidebar";
import { TagFilter } from "@/components/notes/tag-filter";
import {
  getCollections,
  getNote,
  getNotes,
  getTags,
  type Collection,
  type Tag,
} from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parseNotesUrl } from "@/lib/notes-url";

// Signed-in only. The proxy sends visitors without a session to the sign-in
// page, and NotesView checks the session again with the Supabase Auth server
// before it loads any data.
//
// The selected note, search text and tag filter are in the query string
// (/notes?note=12&q=milk&tags=3,7). See lib/notes-url.ts.
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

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
  allTags,
}: {
  noteId: number | null;
  collections: Collection[];
  allTags: Tag[];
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

  return (
    <NoteEditor
      key={note.id}
      note={note}
      collections={collections}
      allTags={allTags}
    />
  );
}

// Reads the request (cookies and search params), so it renders inside Suspense.
async function NotesView({ searchParams }: { searchParams: SearchParams }) {
  // First, before any data loads: redirects to the sign-in page if the
  // session is missing or the Auth server rejects it.
  const user = await requireUser();

  const params = await searchParams;
  const urlState = parseNotesUrl((key) => {
    const value = params[key];
    return Array.isArray(value) ? value[0] : value;
  });

  // Collections and tags are optional: if one fails, the notes still show
  // with a short warning. Tags load first, so tag ids in the URL that no
  // longer exist (a deleted tag) can be dropped from the filter.
  const [collectionsResult, tagsResult] = await Promise.allSettled([
    getCollections(),
    getTags(),
  ]);
  const collections =
    collectionsResult.status === "fulfilled" ? collectionsResult.value : [];
  const tags = tagsResult.status === "fulfilled" ? tagsResult.value : [];
  const warnings = [
    collectionsResult.status === "rejected" &&
      `Could not load collections: ${errorText(collectionsResult.reason)}`,
    tagsResult.status === "rejected" &&
      `Could not load tags, so the tag filter is off: ${errorText(tagsResult.reason)}`,
  ].filter((warning): warning is string => Boolean(warning));

  const selectedTags = tags.filter((tag) => urlState.tagIds.includes(tag.id));
  const filter = { ...urlState, tagIds: selectedTags.map((tag) => tag.id) };
  const filtering = filter.query !== "" || filter.tagIds.length > 0;

  let notes;
  try {
    notes = await getNotes({ query: filter.query, tagIds: filter.tagIds });
  } catch (error) {
    return (
      <main className="md:col-span-2 md:row-span-2">
        <Message title="Could not load notes" text={errorText(error)} />
      </main>
    );
  }

  // Grid areas. Small screens, top to bottom: search, sidebar, workspace.
  // md and up: the sidebar fills the left column; the search sits at the top
  // of the workspace on the right.
  return (
    <>
      <div className="border-b p-4 md:col-start-2 md:row-start-1">
        <NotesSearch />
      </div>
      <aside className="flex min-h-0 flex-col border-b md:col-start-1 md:row-span-2 md:row-start-1 md:border-b-0 md:border-r">
        <div className="space-y-3 border-b p-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-lg font-semibold">Notes</h1>
            <LogoutButton />
          </div>
          {user.email && (
            <p className="truncate text-xs text-muted-foreground" title={user.email}>
              Signed in as {user.email}
            </p>
          )}
          <NewNoteButton />
        </div>
        {warnings.map((warning) => (
          <p key={warning} role="alert" className="border-b p-4 text-xs text-destructive">
            {warning}
          </p>
        ))}
        {tagsResult.status === "fulfilled" && (
          <TagFilter tags={tags} selectedTagIds={filter.tagIds} />
        )}
        <NotesSidebar
          collections={collections}
          notes={notes}
          urlState={filter}
          selectedTags={selectedTags}
        />
      </aside>
      <main className="min-w-0 md:col-start-2 md:row-start-2 md:overflow-y-auto">
        {!filtering && notes.length === 0 ? (
          <Message
            title="No notes yet"
            text={'Click "New note" to create your first note.'}
          />
        ) : (
          <Workspace
            noteId={filter.noteId}
            collections={collections}
            allTags={tags}
          />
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
  return (
    <div className="grid min-h-screen grid-cols-1 content-start md:h-screen md:grid-cols-[18rem_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:content-stretch">
      <Suspense
        fallback={<p className="p-6 text-sm text-muted-foreground">Loading notes...</p>}
      >
        <NotesView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
