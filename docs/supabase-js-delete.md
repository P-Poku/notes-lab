Source: https://supabase.com/docs/reference/javascript/delete

Delete a single record:

```js
const response = await supabase
  .from('countries')
  .delete()
  .eq('id', 1)
```

Delete a record and return it:

```js
const { data, error } = await supabase
  .from('countries')
  .delete()
  .eq('id', 1)
  .select()
```

In notes-lab, `deleteNote()` in `lib/db.ts` uses `delete()` with `.eq('id', id).select('id')` so it can report "not found" when no row was deleted. The database removes the note's `note_tags` rows.
