-- Per-user todo items.
create table public.todo (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 500),
  is_complete boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.todo is 'Todo items, each owned by one auth user.';

-- Index the FK / RLS column.
create index todo_user_id_idx on public.todo (user_id);

-- Keep updated_at current on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger todo_set_updated_at
before update on public.todo
for each row execute function public.set_updated_at();

-- Row Level Security: users can only see and change their own todos.
alter table public.todo enable row level security;

create policy "Users can view their own todos"
on public.todo for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can create their own todos"
on public.todo for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can update their own todos"
on public.todo for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own todos"
on public.todo for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Expose to the Data API for signed-in users only (RLS still applies).
revoke all on table public.todo from anon;
grant select, insert, update, delete on table public.todo to authenticated;
