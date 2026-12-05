-- Remove the practice todo table created in 20261205214220_create_todo_table.sql.
-- Dropping the table also removes its policies, index, trigger and grants.
drop table if exists public.todo;

-- Helper function was only used by the todo trigger.
drop function if exists public.set_updated_at();
