Source: https://supabase.com/docs/reference/javascript/insert

Create a record:

```js
const { error } = await supabase
  .from('countries')
  .insert({ id: 1, name: 'Mordor' })
```

Create a record and return it:

```js
const { data, error } = await supabase
  .from('countries')
  .insert({ id: 1, name: 'Mordor' })
  .select()
```

In notes-lab, `createNote()` in `lib/db.ts` uses `insert()` followed by `.select('id')` to add an "Untitled note" to `notes` and get back its id.
