-- Per-user data: every collection, note and tag belongs to one user, and each
-- signed-in user can only see and change their own rows. note_tags rows belong
-- to the user who owns the note.
--
-- Replaces the temporary no-login access ("TEMP no-auth: ..." policies and
-- "Anyone can read notes") and removes all table access for the anon role.

-- 1. Owner column. The default auth.uid() fills it in from the signed-in
--    user's JWT, so the app does not have to send it on insert.
alter table public.collections
  add column user_id uuid default auth.uid()
    references auth.users (id) on delete cascade;

alter table public.notes
  add column user_id uuid default auth.uid()
    references auth.users (id) on delete cascade;

alter table public.tags
  add column user_id uuid default auth.uid()
    references auth.users (id) on delete cascade;

-- 2. The existing sample rows belong to nobody, so remove them.
--    Children first, so no foreign key action is needed.
delete from public.note_tags;
delete from public.notes;
delete from public.collections;
delete from public.tags;

alter table public.collections alter column user_id set not null;
alter table public.notes alter column user_id set not null;
alter table public.tags alter column user_id set not null;

-- 3. Tag names are unique per user, not across all users.
--    The new constraint's index (user_id, name) also serves user_id lookups.
alter table public.tags drop constraint tags_name_key;
alter table public.tags
  add constraint tags_user_id_name_key unique (user_id, name);

-- Indexes for the RLS checks on user_id (and the foreign keys).
create index collections_user_id_idx on public.collections (user_id);
create index notes_user_id_idx on public.notes (user_id);

-- 4. Remove the temporary no-login access.
do $$
declare
  policy record;
begin
  for policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and policyname like 'TEMP no-auth%'
  loop
    execute format(
      'drop policy %I on %I.%I',
      policy.policyname, policy.schemaname, policy.tablename
    );
  end loop;
end;
$$;

drop policy if exists "Anyone can read notes" on public.notes;

revoke all on table public.collections from anon;
revoke all on table public.notes from anon;
revoke all on table public.tags from anon;
revoke all on table public.note_tags from anon;

-- Signed-in users reach the tables through the Data API. Grant explicitly:
-- new tables are no longer exposed to the Data API automatically.
grant select, insert, update, delete on table public.collections to authenticated;
grant select, insert, update, delete on table public.notes to authenticated;
grant select, insert, update, delete on table public.tags to authenticated;
grant select, insert, update, delete on table public.note_tags to authenticated;

-- RLS was already enabled on all four tables; keep it that way.
alter table public.collections enable row level security;
alter table public.notes enable row level security;
alter table public.tags enable row level security;
alter table public.note_tags enable row level security;

-- 5. Per-user policies. (select auth.uid()) is evaluated once per query,
--    not once per row.

-- collections
create policy "Users can read their own collections"
on public.collections for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own collections"
on public.collections for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own collections"
on public.collections for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own collections"
on public.collections for delete to authenticated
using ((select auth.uid()) = user_id);

-- notes. A note can only be put in a collection of the same user.
create policy "Users can read their own notes"
on public.notes for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own notes"
on public.notes for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and (
    collection_id is null
    or exists (
      select 1 from public.collections c
      where c.id = notes.collection_id
        and c.user_id = (select auth.uid())
    )
  )
);

create policy "Users can update their own notes"
on public.notes for update to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and (
    collection_id is null
    or exists (
      select 1 from public.collections c
      where c.id = notes.collection_id
        and c.user_id = (select auth.uid())
    )
  )
);

create policy "Users can delete their own notes"
on public.notes for delete to authenticated
using ((select auth.uid()) = user_id);

-- tags
create policy "Users can read their own tags"
on public.tags for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own tags"
on public.tags for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own tags"
on public.tags for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own tags"
on public.tags for delete to authenticated
using ((select auth.uid()) = user_id);

-- note_tags: owned through the note. Writes also require the tag to belong to
-- the same user, so a note cannot be linked to someone else's tag.
create policy "Users can read tags on their own notes"
on public.note_tags for select to authenticated
using (
  exists (
    select 1 from public.notes n
    where n.id = note_tags.note_id
      and n.user_id = (select auth.uid())
  )
);

create policy "Users can tag their own notes"
on public.note_tags for insert to authenticated
with check (
  exists (
    select 1 from public.notes n
    where n.id = note_tags.note_id
      and n.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.tags t
    where t.id = note_tags.tag_id
      and t.user_id = (select auth.uid())
  )
);

create policy "Users can update tags on their own notes"
on public.note_tags for update to authenticated
using (
  exists (
    select 1 from public.notes n
    where n.id = note_tags.note_id
      and n.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.notes n
    where n.id = note_tags.note_id
      and n.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.tags t
    where t.id = note_tags.tag_id
      and t.user_id = (select auth.uid())
  )
);

create policy "Users can remove tags from their own notes"
on public.note_tags for delete to authenticated
using (
  exists (
    select 1 from public.notes n
    where n.id = note_tags.note_id
      and n.user_id = (select auth.uid())
  )
);
