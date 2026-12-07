Source: https://supabase.com/docs/reference/javascript/ilike

With `select()`:

```js
const { data, error } = await supabase
  .from('characters')
  .select()
  .ilike('name', '%lu%')
```

In notes-lab, `lib/db.ts` uses `.ilike()` without wildcards to find an existing tag by name regardless of case, so adding "Work" to a note reuses the tag "work" instead of creating a second one. The search uses `ilike` too, inside `.or()` (see `supabase-js-or.md`).
