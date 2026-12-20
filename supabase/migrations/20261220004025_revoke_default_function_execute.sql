-- Least privilege for functions created from now on.
--
-- By default every new function can be executed by PUBLIC (a Postgres
-- built-in), and Supabase's default privileges also grant EXECUTE on new
-- functions in public to anon and authenticated. Any function created in
-- public is then callable by anyone through /rest/v1/rpc/, including a
-- security definer function that bypasses RLS.
--
-- Migrations run as postgres, so these are the defaults that apply to our
-- functions. After this, a new function is executable only by its owner,
-- postgres (service_role gets no default grant either): a migration that adds
-- a function the app must call grants EXECUTE to authenticated explicitly. Trigger functions need no grant,
-- because Postgres checks EXECUTE only when the trigger is created.
--
-- The PUBLIC grant comes from the global default, and a per-schema
-- "in schema public" revoke cannot remove a global grant. So the PUBLIC revoke
-- is global: it covers functions postgres creates in any schema. The anon and
-- authenticated grants are per-schema, so they are revoked for public only.
--
-- Existing functions are not changed: the only one, public.set_updated_at(),
-- already has EXECUTE revoked (20261219080126).

alter default privileges for role postgres
  revoke execute on functions from public;

alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
