Source: https://supabase.com/docs/reference/javascript/order

With `select()`:

```js
const { data, error } = await supabase
  .from('characters')
  .select('id, name')
  .order('id', { ascending: false })
```

The docs page says: "You can call this method multiple times to order by multiple columns."

In notes-lab, `getNotes()` in `lib/db.ts` calls `.order()` twice: first by `updated_at` (newest first), then by `id` (newest first) so notes with the same `updated_at` stay in a fixed order. It also passes `nullsFirst: false` so notes without an `updated_at` go last. The docs page does not show an example with `nullsFirst`.
