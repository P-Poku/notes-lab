-- Least privilege for tables created from now on.
--
-- 20261219080126 removed TRUNCATE, REFERENCES, TRIGGER and MAINTAIN from the
-- four existing tables, but the project's default privileges still give anon
-- and authenticated those four on every new table that postgres creates in
-- public. TRUNCATE ignores RLS, so a new table would be emptied in one call.
--
-- Migrations run as postgres, so these are the defaults that apply to our
-- tables. After this, a new table gives anon nothing and authenticated
-- nothing: each migration that creates a table must grant select, insert,
-- update and delete to authenticated explicitly (see AGENTS.md).
--
-- Not changed here: tables, sequences and functions that other roles (such as
-- supabase_admin) create in public, and default privileges for sequences and
-- functions.

alter default privileges for role postgres in schema public
  revoke all on tables from anon;

alter default privileges for role postgres in schema public
  revoke truncate, references, trigger, maintain on tables from authenticated;
