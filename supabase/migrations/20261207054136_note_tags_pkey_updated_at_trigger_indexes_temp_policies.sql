-- 1. Fix the primary key name on note_tags (the dashboard created it with a space).
--    Renaming the constraint also renames its index.
alter table public.note_tags
  rename constraint "note _tags_pkey" to note_tags_pkey;

-- 2. Keep notes.updated_at current on every update.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger notes_set_updated_at
before update on public.notes
for each row
execute function public.set_updated_at();

-- 3. Index the foreign keys that had no index.
--    (note_tags.note_id is already covered by the primary key (note_id, tag_id).)
create index notes_collection_id_idx on public.notes (collection_id);
create index note_tags_tag_id_idx on public.note_tags (tag_id);

-- 4. TEMPORARY: full access without login, until the authentication lesson.
--    Every policy below starts with "TEMP no-auth:" so they are easy to find and drop:
--      select policyname, tablename from pg_policies where policyname like 'TEMP no-auth:%';
--    RLS stays enabled on all tables.
--    Reading notes is already allowed by the existing "Anyone can read notes" policy.
--    Roles: anon (publishable key, not logged in) and authenticated (publishable key,
--    logged in), the same roles as the existing read policy.

-- Table privileges: policies only filter rows; the roles also need these grants.
-- (The project's default privileges gave them none of these on the new tables.)
grant insert, update, delete on table public.notes to anon, authenticated;
grant select, insert, update, delete on table public.collections to anon, authenticated;
grant select, insert, update, delete on table public.tags to anon, authenticated;
grant select, insert, update, delete on table public.note_tags to anon, authenticated;

-- notes (select is covered by "Anyone can read notes")
create policy "TEMP no-auth: anyone can insert notes"
on public.notes for insert to anon, authenticated
with check (true);

create policy "TEMP no-auth: anyone can update notes"
on public.notes for update to anon, authenticated
using (true) with check (true);

create policy "TEMP no-auth: anyone can delete notes"
on public.notes for delete to anon, authenticated
using (true);

-- collections
create policy "TEMP no-auth: anyone can read collections"
on public.collections for select to anon, authenticated
using (true);

create policy "TEMP no-auth: anyone can insert collections"
on public.collections for insert to anon, authenticated
with check (true);

create policy "TEMP no-auth: anyone can update collections"
on public.collections for update to anon, authenticated
using (true) with check (true);

create policy "TEMP no-auth: anyone can delete collections"
on public.collections for delete to anon, authenticated
using (true);

-- tags
create policy "TEMP no-auth: anyone can read tags"
on public.tags for select to anon, authenticated
using (true);

create policy "TEMP no-auth: anyone can insert tags"
on public.tags for insert to anon, authenticated
with check (true);

create policy "TEMP no-auth: anyone can update tags"
on public.tags for update to anon, authenticated
using (true) with check (true);

create policy "TEMP no-auth: anyone can delete tags"
on public.tags for delete to anon, authenticated
using (true);

-- note_tags
create policy "TEMP no-auth: anyone can read note_tags"
on public.note_tags for select to anon, authenticated
using (true);

create policy "TEMP no-auth: anyone can insert note_tags"
on public.note_tags for insert to anon, authenticated
with check (true);

create policy "TEMP no-auth: anyone can update note_tags"
on public.note_tags for update to anon, authenticated
using (true) with check (true);

create policy "TEMP no-auth: anyone can delete note_tags"
on public.note_tags for delete to anon, authenticated
using (true);
