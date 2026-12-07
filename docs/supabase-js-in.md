Source: https://supabase.com/docs/reference/javascript/in

With `select()`:

```js
const { data, error } = await supabase
  .from('characters')
  .select()
  .in('name', ['Leia', 'Han'])
```

In notes-lab, `lib/db.ts` uses `.in()` for the tag filter: `.in('tag_id', tagIds)` finds the `note_tags` rows for the selected tags, and `.in('id', noteIds)` then loads only the notes that have every one of those tags.
