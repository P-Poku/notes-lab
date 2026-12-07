Source: https://supabase.com/docs/reference/javascript/single

With `select()`:

```js
const { data, error } = await supabase
  .from('characters')
  .select('name')
  .limit(1)
  .single()
```

In notes-lab, `createNote()` in `lib/db.ts` ends with `.single()` because an insert of one row returns exactly one row, so `data` is an object, not an array.
