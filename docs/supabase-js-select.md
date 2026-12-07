Source: https://supabase.com/docs/reference/javascript/select

```js
const { data, error } = await supabase
  .from('characters')
  .select()
```

In notes-lab we will use `select()` in `app/lib/db.ts` to read rows from `notes`, `collections` and `tags` instead of the docs' example `characters` table. For notes we will use a nested select, `.from('notes').select('id, title, body, collection_id, updated_at, collections(name), tags(name)')`, so each note comes back with its collection's name and its tag names (the tags are found through the `note_tags` link table).
