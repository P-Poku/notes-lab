Source: https://supabase.com/docs/reference/javascript/select

Query referenced tables through a join table:

```js
const { data, error } = await supabase
  .from('users')
  .select(`
    name,
    teams (
      name
    )
  `)
```

In notes-lab, `lib/db.ts` uses this to load each note with its tags: `.from('notes').select('id, title, ..., tags(id, name)')`. Supabase finds the tags through the `note_tags` join table, because `note_tags` has foreign keys to both `notes` and `tags`.
