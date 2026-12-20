-- Least privilege for signed-in users.
--
-- The project's old default privileges gave anon and authenticated TRUNCATE,
-- REFERENCES, TRIGGER and MAINTAIN on new tables. 20261208002737 removed
-- everything from anon, but authenticated kept these four. TRUNCATE ignores
-- RLS and would empty a table for every user. The app only needs select,
-- insert, update and delete, which stay as they are.

revoke truncate, references, trigger, maintain
  on table public.collections, public.notes, public.tags, public.note_tags
  from authenticated;

-- set_updated_at() only runs as the notes_set_updated_at trigger. Nobody needs
-- to call it directly, so remove the default EXECUTE grant to PUBLIC and the
-- Supabase grants to anon and authenticated. The trigger keeps working:
-- Postgres checks EXECUTE on a trigger function only when the trigger is
-- created, not each time it fires.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
