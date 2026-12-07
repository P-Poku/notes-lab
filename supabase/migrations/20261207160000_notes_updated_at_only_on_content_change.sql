-- notes.updated_at should mean "the content was last edited", not "the row
-- was last touched". Before this migration, moving a note to another
-- collection (an update of collection_id only) also bumped updated_at, so the
-- moved note jumped to the top of the sidebar list.
--
-- Recreate the trigger with a WHEN condition: it now fires only when the
-- title or the body actually changes. The function public.set_updated_at()
-- stays as it is.

drop trigger if exists notes_set_updated_at on public.notes;

create trigger notes_set_updated_at
before update on public.notes
for each row
when (
  old.title is distinct from new.title
  or old.body is distinct from new.body
)
execute function public.set_updated_at();
