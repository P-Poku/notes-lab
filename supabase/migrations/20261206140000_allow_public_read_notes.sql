-- Temporary: let anyone read notes so the /notes page works before authentication exists.
-- Read only. Inserts, updates and deletes are still blocked by RLS.
-- Replace with per-user rules in the authentication lesson.
create policy "Anyone can read notes"
on public.notes for select
to anon, authenticated
using (true);

grant select on table public.notes to anon, authenticated;
