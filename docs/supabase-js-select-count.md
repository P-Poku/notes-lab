Source: https://supabase.com/docs/reference/javascript/select

Querying referenced table with count:

```js
const { data, error } = await supabase
  .from('orchestral_sections')
  .select(`*, instruments(count)`)
```

In notes-lab, `lib/db.ts` uses `.from('tags').select('id, name, note_tags(count)')` to know how many notes use each tag. The sidebar's tag filter shows the count and hides tags that are on no note.
