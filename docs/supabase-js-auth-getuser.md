Source: https://supabase.com/docs/reference/javascript/auth-getuser

```js
const { data: { user } } = await supabase.auth.getUser()
```

The docs say: "This method performs a network request to the Supabase Auth server, so the returned value is authentic" and can be used to base authorization rules on.

In notes-lab we use `getUser()` in `requireUser()` (`lib/auth.ts`). The `/notes` page and its Server Actions call it before they read or change any data, so every request is checked with the Supabase Auth server, not only with the cookie in the browser. If there is no user, `requireUser()` redirects to `/auth/login`.

The proxy (`lib/supabase/proxy.ts`) keeps using the template's `getClaims()`, which refreshes the session cookie on every request and checks the JWT. The Supabase Next.js guide recommends `getClaims()` for protecting pages; we use `getUser()` on `/notes` because our authentication rule asks for a check with the Auth server.
