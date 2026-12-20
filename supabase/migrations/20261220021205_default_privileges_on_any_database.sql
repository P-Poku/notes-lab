-- Make the default privileges for new tables and functions the same on any
-- database, not only on the online project.
--
-- 20261219082557 says a new table gives authenticated nothing, but it only
-- revokes TRUNCATE, REFERENCES, TRIGGER and MAINTAIN. That holds online,
-- where the defaults never gave authenticated SELECT, INSERT, UPDATE or
-- DELETE. On a fresh database (supabase start, a branch, a new project),
-- Supabase's standard defaults grant ALL on new tables to authenticated, so
-- those four would remain.
--
-- 20261220004025 leaves new functions executable only by postgres online,
-- because service_role has no default EXECUTE there. On a fresh database,
-- Supabase's standard defaults also grant EXECUTE on new functions in public
-- to service_role.
--
-- Online, both statements change nothing. Each migration that creates a table
-- or a function the app must reach grants it explicitly (see AGENTS.md).

alter default privileges for role postgres in schema public
  revoke all on tables from authenticated;

alter default privileges for role postgres in schema public
  revoke execute on functions from service_role;
