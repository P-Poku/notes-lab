Source: https://supabase.com/docs/guides/auth/debugging/error-codes

The page has no code example to paste. Its guidance, quoted:

> Always use `error.code` and `error.name` to identify errors, not string matching on error messages.

> Avoid relying solely on HTTP status codes, as they may change unexpectedly.

In summary, the page says that errors from `supabase.auth` are `AuthError`s. Errors from the Auth server are `AuthApiError`s and always have a `code`. Check for them with `isAuthApiError(error)`, not `instanceof`.

The codes notes-lab handles:

| Code | Description from the page |
|---|---|
| `invalid_credentials` | "Login credentials or grant type not recognized." |
| `email_not_confirmed` | "Signing in is not allowed for this user as the email address is not confirmed." |
| `user_already_exists` | "User with this information (email address, phone number) cannot be created again as it already exists." |
| `email_exists` | "Email address already exists in the system." |
| `weak_password` | "User is signing up or changing their password without meeting the password strength criteria." |
| `same_password` | "A user that is updating their password must use a different password than the one currently used." |
| `over_request_rate_limit` | "Too many requests have been sent by this client (IP address)." |
| `over_email_send_rate_limit` | "Too many emails have been sent to this email address." |
| `email_address_invalid` | "Example and test domains are currently not supported." |

In notes-lab, `lib/auth-form-errors.ts` maps these codes to fixed messages for the sign-in, sign-up, forgot-password and update-password forms. Sign-in shows one message whether the email or the password is wrong, or the email is unconfirmed. On sign-up, an email that already has an account goes to the same success page as a new sign-up. On forgot-password, the email rate limit is shown as "email sent". So none of these forms show whether an email has an account.

The trade-off: with Supabase's built-in email sending, the email rate limit also applies to the whole project (a few emails per hour), not only to one address. Once it is reached, every user who asks for a reset is told an email was sent when none was. The app does not log this, because the form runs in the browser and a log would reveal the account to the person asking. Supabase Auth logs each limit hit (HTTP 429): check the Auth logs in the dashboard, or set up custom SMTP, which has a higher limit.
