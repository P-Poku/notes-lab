Source: https://supabase.com/docs/reference/javascript/eq

With `select()`:

```js
const { data, error } = await supabase
  .from('characters')
  .select()
  .eq('name', 'Leia')
```

In notes-lab, `lib/db.ts` uses `.eq('id', id)` to pick one note in `getNote()`, `updateNote()` and `deleteNote()`.
