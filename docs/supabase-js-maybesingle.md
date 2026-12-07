Source: https://supabase.com/docs/reference/javascript/maybesingle

With `select()`:

```js
const { data, error } = await supabase
  .from('characters')
  .select()
  .eq('name', 'Katniss')
  .maybeSingle()
```

In notes-lab, `getNote()` in `lib/db.ts` uses `.maybeSingle()`, so a note id that does not exist gives `data: null` instead of an error. The page then shows "Note not found".
