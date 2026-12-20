// Fixed messages for errors from the Supabase Auth calls in the auth forms.
// The forms never show Supabase's own error text. The sign-in, sign-up and
// forgot-password forms also give the same answer whether or not an account
// exists for the email, so an outsider cannot use them to find out which
// emails are registered.
// Error codes: https://supabase.com/docs/guides/auth/debugging/error-codes
// (see docs/supabase-js-auth-error-codes.md).

import { isAuthApiError } from "@supabase/supabase-js";

/** The form should continue as if the call succeeded. */
export const TREAT_AS_SUCCESS = "treat_as_success";

type FormResult = string | typeof TREAT_AS_SUCCESS;

const MESSAGES = {
  signIn:
    "Could not sign in. Check your email and password and try again. If you just signed up, confirm your email first.",
  signUp: "Could not create the account right now. Try again later.",
  resetEmail: "Could not send the reset email right now. Try again later.",
  updatePassword:
    "Could not save the new password. Request a new reset link and try again.",
  weakPassword: "Choose a stronger password.",
  samePassword: "Choose a password that is different from your current one.",
  invalidEmail: "Use a different email address.",
  tooManyRequests: "Too many attempts. Wait a few minutes and try again.",
} as const;

function codeOf(error: unknown): string | undefined {
  return isAuthApiError(error) ? error.code : undefined;
}

/** Sign-in: one message for wrong email, wrong password or unconfirmed email. */
export function signInErrorMessage(error: unknown): string {
  return codeOf(error) === "over_request_rate_limit"
    ? MESSAGES.tooManyRequests
    : MESSAGES.signIn;
}

/** Sign-up: an email that already has an account looks like a new sign-up. */
export function signUpErrorMessage(error: unknown): FormResult {
  switch (codeOf(error)) {
    case "user_already_exists":
    case "email_exists":
      return TREAT_AS_SUCCESS;
    case "weak_password":
      return MESSAGES.weakPassword;
    case "email_address_invalid":
      return MESSAGES.invalidEmail;
    case "over_request_rate_limit":
      return MESSAGES.tooManyRequests;
    default:
      // Includes over_email_send_rate_limit, which can depend on whether the
      // email already has an account.
      return MESSAGES.signUp;
  }
}

/**
 * Forgot password: over_email_send_rate_limit can be counted per address, so
 * showing it would reveal that the address has an account. Treat it as sent.
 *
 * Trade-off: with Supabase's built-in email sending the limit also applies to
 * the whole project (a few emails per hour). Once that is reached, every user
 * is told the email was sent when none was. Do not log this case here: this
 * code runs in the browser, so a log would reveal the account to the person
 * asking. Supabase Auth logs each limit hit (HTTP 429) on its side; check
 * those logs, or use custom SMTP, which has a higher limit.
 */
export function resetEmailErrorMessage(error: unknown): FormResult {
  switch (codeOf(error)) {
    case "over_email_send_rate_limit":
      return TREAT_AS_SUCCESS;
    case "over_request_rate_limit":
      return MESSAGES.tooManyRequests;
    default:
      return MESSAGES.resetEmail;
  }
}

/** Update password: the user is already signed in through the reset link. */
export function updatePasswordErrorMessage(error: unknown): string {
  switch (codeOf(error)) {
    case "weak_password":
      return MESSAGES.weakPassword;
    case "same_password":
      return MESSAGES.samePassword;
    case "over_request_rate_limit":
      return MESSAGES.tooManyRequests;
    default:
      return MESSAGES.updatePassword;
  }
}
