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
