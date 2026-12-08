Source: https://supabase.com/docs/reference/javascript/auth-signout

```js
const { error } = await supabase.auth.signOut()
```

The default `scope` is `'global'`: it signs the user out of every device they are signed in on. The docs suggest `{ scope: 'local' }` (this device only) for most apps.

In notes-lab the sign-out button on `/notes` reuses the template's `LogoutButton` (`components/logout-button.tsx`). It calls `signOut()` with the browser client and then sends the user to the sign-in page, `/auth/login`. It keeps the default global scope.
