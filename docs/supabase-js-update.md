Source: https://supabase.com/docs/reference/javascript/update

Updating your data:

```js
const { error } = await supabase
  .from('instruments')
  .update({ name: 'piano' })
  .eq('id', 1)
```

Update a record and return it:

```js
const { data, error } = await supabase
  .from('instruments')
  .update({ name: 'piano' })
  .eq('id', 1)
  .select()
```

In notes-lab, `updateNote()` in `lib/db.ts` uses `update()` with `.eq('id', id).select('id')` to save a note's title and body. It checks that a row came back, because RLS hides blocked rows instead of returning an error. `updated_at` is set by a database trigger, not here.
