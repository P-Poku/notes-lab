Source: https://supabase.com/docs/reference/javascript/or

With `select()`:

```js
const { data, error } = await supabase
  .from('characters')
  .select('name')
  .or('id.eq.2,name.eq.Han')
```

In notes-lab, `lib/db.ts` uses `.or()` for search, so a note matches when its title or its body contains the search text: `.or('title.ilike."%text%",body.ilike."%text%"')`. The value is put in double quotes because the search text can contain commas, dots or parentheses, which `.or()` would otherwise read as part of the filter.
