# Supabase schema

This document describes the database of the **notes-lab** Supabase project: the
four tables in the `public` schema, how they relate, who owns each row, and the
row level security policies that keep each user's data private.

The source of truth is the migrations in `supabase/migrations`. The TypeScript
types in `lib/supabase/database.types.ts` are generated from the online database.
Update this document in the same pull request as any migration.

## Overview

- Every collection, note and tag belongs to one user (`user_id`).
- A note can belong to one collection. A collection can contain many notes.
- A note can have many tags. A tag can be used on many notes.
- `note_tags` is the link table that connects notes and tags. A `note_tags` row
  belongs to the owner of its note.

```
auth.users 1 ──── * collections 1 ──── * notes * ──── * tags
           1 ──── * notes                    (via note_tags)
           1 ──── * tags
```

## Ownership: the `user_id` column

`collections`, `notes` and `tags` each have a `user_id` column:

- **Meaning:** the user who owns the row. It references `auth.users (id)`.
- **How it is filled:** it defaults to `auth.uid()`, the id of the signed-in
  user taken from the request's JWT. The app does not send it on insert.
  The insert policies reject a row whose `user_id` is not the signed-in user.
- **Required:** it is `not null`.
- **On delete:** deleting a user deletes all of their collections, notes and
  tags (`on delete cascade`), and through the notes and tags their `note_tags`
  rows too.

`note_tags` has no `user_id` column. A link row is owned through its note: it
belongs to the user who owns `note_id`.

## Tables

### collections

A named group of notes, such as "Work" or "Recipes".

| Column       | Type          | Notes                                                            |
|--------------|---------------|------------------------------------------------------------------|
| `id`         | `bigint`      | Primary key, generated automatically.                            |
| `created_at` | `timestamptz` | Required. Defaults to the current time.                          |
| `name`       | `text`        | Required.                                                        |
| `user_id`    | `uuid`        | Required. The owner. Defaults to `auth.uid()`. References `auth.users`, cascade on delete. |

A collection can contain many notes. Deleting a collection does not delete its
notes: their `collection_id` is set to empty (null).

### notes

A single note.

| Column          | Type          | Notes                                                        |
|-----------------|---------------|--------------------------------------------------------------|
| `id`            | `bigint`      | Primary key, generated automatically.                        |
| `title`         | `text`        | Required. Between 1 and 500 characters.                      |
| `body`          | `text`        | Optional.                                                    |
| `created_at`    | `timestamptz` | Required. Defaults to the current time.                      |
| `updated_at`    | `timestamptz` | Defaults to the current time. Updated by a trigger when the title or body changes. |
| `collection_id` | `bigint`      | Optional. The collection this note belongs to.               |
| `user_id`       | `uuid`        | Required. The owner. Defaults to `auth.uid()`. References `auth.users`, cascade on delete. |

- A note can belong to one collection, or to none. The collection must belong
  to the same user (checked by the insert and update policies).
- A note can have many tags, through `note_tags`.
- The trigger `notes_set_updated_at` sets `updated_at` to the current time only
  when an update changes `title` or `body`. Moving a note to another
  collection does not change `updated_at`. The app never sets `updated_at`.
- The trigger runs the function `public.set_updated_at()`. No role can call
  that function directly (`execute` is revoked from `public`, `anon` and
  `authenticated`); the trigger still fires, because Postgres checks
  `execute` only when a trigger is created.

### tags

A label that can be attached to notes, such as "urgent" or "idea".

| Column       | Type          | Notes                                                            |
|--------------|---------------|------------------------------------------------------------------|
| `id`         | `bigint`      | Primary key, generated automatically.                            |
| `created_at` | `timestamptz` | Required. Defaults to the current time.                          |
| `name`       | `text`        | Required. Unique per user.                                       |
| `user_id`    | `uuid`        | Required. The owner. Defaults to `auth.uid()`. References `auth.users`, cascade on delete. |

A tag can be used on many notes. One user cannot have two tags with the same
name (`tags_user_id_name_key` on `(user_id, name)`); different users can.

### note_tags

Connects notes and tags. Each row means "this note has this tag".

| Column       | Type          | Notes                                   |
|--------------|---------------|-----------------------------------------|
| `note_id`    | `bigint`      | Required. The note.                     |
| `tag_id`     | `bigint`      | Required. The tag.                      |
| `created_at` | `timestamptz` | Required. Defaults to the current time. |

- There is no `user_id` column. A row belongs to the owner of its note, and
  the policies only allow linking a note to a tag of the same user.
- The primary key is the pair (`note_id`, `tag_id`), so a note cannot have the
  same tag twice.
- Deleting a note removes its rows here. Deleting a tag removes its rows here
  too. The other side is not deleted.

## Indexes

Besides the primary keys, these indexes speed up lookups through the
relationships and the ownership checks:

- `notes_collection_id_idx` on `notes (collection_id)`: find the notes in a collection.
- `note_tags_tag_id_idx` on `note_tags (tag_id)`: find the notes that have a tag.
- `collections_user_id_idx` on `collections (user_id)`: find a user's collections.
- `notes_user_id_idx` on `notes (user_id)`: find a user's notes.
- `tags_user_id_name_key` on `tags (user_id, name)`: the unique tag name per
  user; it also serves lookups of a user's tags.

## Access rules (row level security)

Row level security is enabled on all four tables. It is never disabled.

**Grants.** The `authenticated` role (signed in) has only `select`, `insert`,
`update` and `delete` on all four tables. It does not have `truncate`,
`references`, `trigger` or `maintain`: `truncate` ignores row level security
and would empty a table for every user. The `anon` role (not signed in) has
no access to any of them.

To list the grants (this reads the tables' access lists directly, because
`information_schema` hides grants that do not involve the role running the
query):

```sql
select g.rolname as grantee, c.relname as table_name,
       string_agg(a.privilege_type, ', ' order by a.privilege_type) as privileges
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral aclexplode(c.relacl) a
join pg_roles g on g.oid = a.grantee
where n.nspname = 'public' and c.relkind = 'r'
  and g.rolname in ('anon', 'authenticated')
group by g.rolname, c.relname
order by g.rolname, c.relname;
```

**Policies.** There are 16 policies, four per table, all for the
`authenticated` role. `(select auth.uid())` is the signed-in user's id,
evaluated once per query. For `update`, *Using* decides which rows can be
changed and *With check* decides what the changed row may look like.

| Table         | Policy name                                  | Command  | Applies to      | What it checks |
|---------------|----------------------------------------------|----------|-----------------|----------------|
| `collections` | Users can read their own collections         | `select` | `authenticated` | Using: `user_id` is the signed-in user. |
| `collections` | Users can create their own collections       | `insert` | `authenticated` | With check: `user_id` is the signed-in user. |
| `collections` | Users can update their own collections       | `update` | `authenticated` | Using and with check: `user_id` is the signed-in user. |
| `collections` | Users can delete their own collections       | `delete` | `authenticated` | Using: `user_id` is the signed-in user. |
| `notes`       | Users can read their own notes               | `select` | `authenticated` | Using: `user_id` is the signed-in user. |
| `notes`       | Users can create their own notes             | `insert` | `authenticated` | With check: `user_id` is the signed-in user, and `collection_id` is null or a collection of the signed-in user. |
| `notes`       | Users can update their own notes             | `update` | `authenticated` | Using: `user_id` is the signed-in user. With check: same, and `collection_id` is null or a collection of the signed-in user. |
| `notes`       | Users can delete their own notes             | `delete` | `authenticated` | Using: `user_id` is the signed-in user. |
| `tags`        | Users can read their own tags                | `select` | `authenticated` | Using: `user_id` is the signed-in user. |
| `tags`        | Users can create their own tags              | `insert` | `authenticated` | With check: `user_id` is the signed-in user. |
| `tags`        | Users can update their own tags              | `update` | `authenticated` | Using and with check: `user_id` is the signed-in user. |
| `tags`        | Users can delete their own tags              | `delete` | `authenticated` | Using: `user_id` is the signed-in user. |
| `note_tags`   | Users can read tags on their own notes       | `select` | `authenticated` | Using: the note belongs to the signed-in user. |
| `note_tags`   | Users can tag their own notes                | `insert` | `authenticated` | With check: the note and the tag both belong to the signed-in user. |
| `note_tags`   | Users can update tags on their own notes     | `update` | `authenticated` | Using: the note belongs to the signed-in user. With check: the note and the tag both belong to the signed-in user. |
| `note_tags`   | Users can remove tags from their own notes   | `delete` | `authenticated` | Using: the note belongs to the signed-in user. |

To list them:

```sql
select tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
order by tablename, cmd;
```
