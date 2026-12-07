# Supabase schema

This document describes the database of the **notes-lab** Supabase project: the
four tables in the `public` schema, how they relate, and the temporary access
rules that are in place until the authentication lesson.

The source of truth is the migrations in `supabase/migrations`. The TypeScript
types in `lib/supabase/database.types.ts` are generated from the online database.

## Overview

- A note can belong to one collection. A collection can contain many notes.
- A note can have many tags. A tag can be used on many notes.
- `note_tags` is the link table that connects notes and tags.

```
collections 1 ──── * notes * ──── * tags
                         (via note_tags)
```

## Tables

### collections

A named group of notes, such as "Work" or "Recipes".

| Column       | Type          | Notes                                  |
|--------------|---------------|----------------------------------------|
| `id`         | `bigint`      | Primary key, generated automatically.  |
| `created_at` | `timestamptz` | Required. Defaults to the current time.|
| `name`       | `text`        | Required.                              |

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
| `updated_at`    | `timestamptz` | Set to the current time when a note is created or updated.   |
| `collection_id` | `bigint`      | Optional. The collection this note belongs to.               |

- A note can belong to one collection, or to none.
- A note can have many tags, through `note_tags`.
- The trigger `notes_set_updated_at` sets `updated_at` to the current time
  whenever a note is updated.
- There is no `user_id` column yet. Notes are not tied to a user until the
  authentication lesson.

### tags

A label that can be attached to notes, such as "urgent" or "idea".

| Column       | Type          | Notes                                   |
|--------------|---------------|-----------------------------------------|
| `id`         | `bigint`      | Primary key, generated automatically.   |
| `created_at` | `timestamptz` | Required. Defaults to the current time. |
| `name`       | `text`        | Required. Must be unique.               |

A tag can be used on many notes. Two tags cannot have the same name.

### note_tags

Connects notes and tags. Each row means "this note has this tag".

| Column       | Type          | Notes                                   |
|--------------|---------------|-----------------------------------------|
| `note_id`    | `bigint`      | Required. The note.                     |
| `tag_id`     | `bigint`      | Required. The tag.                      |
| `created_at` | `timestamptz` | Required. Defaults to the current time. |

- The primary key is the pair (`note_id`, `tag_id`), so a note cannot have the
  same tag twice.
- Deleting a note removes its rows here. Deleting a tag removes its rows here
  too. The other side is not deleted.

## Indexes

Besides the primary keys and the unique tag name, these indexes speed up
lookups through the relationships:

- `notes_collection_id_idx` on `notes (collection_id)`: find the notes in a collection.
- `note_tags_tag_id_idx` on `note_tags (tag_id)`: find the notes that have a tag.

## Access rules (row level security)

Row level security is enabled on all four tables. It is never disabled.

The app has no login yet, so temporary policies let anyone with the
publishable key read and change data. They apply to both the `anon` role (not
logged in) and the `authenticated` role (logged in).

| Table         | Read                    | Insert | Update | Delete |
|---------------|-------------------------|--------|--------|--------|
| `notes`       | "Anyone can read notes" | TEMP   | TEMP   | TEMP   |
| `collections` | TEMP                    | TEMP   | TEMP   | TEMP   |
| `tags`        | TEMP                    | TEMP   | TEMP   | TEMP   |
| `note_tags`   | TEMP                    | TEMP   | TEMP   | TEMP   |

Every temporary policy is named `TEMP no-auth: anyone can <action> <table>`.
To list them:

```sql
select tablename, policyname
from pg_policies
where policyname like 'TEMP no-auth:%' or policyname = 'Anyone can read notes';
```

**These policies will be replaced in the authentication lesson.** That lesson
will add a `user_id` column, drop all `TEMP no-auth:` policies and the
"Anyone can read notes" policy, revoke the matching table grants from `anon`,
and add per-user policies. All of it will happen in a migration.
