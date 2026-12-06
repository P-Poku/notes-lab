-- Notes: a required title, an optional body, and an automatic creation timestamp.
create table public.notes (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 500),
  body text,
  created_at timestamptz not null default now()
);

comment on table public.notes is 'Notes with a required title and an optional body.';

-- Row Level Security: on by default so the table is not open through the Data API.
-- No policies yet, so only the service role (and the dashboard) can read or write rows.
alter table public.notes enable row level security;
