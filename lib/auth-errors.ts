// Error codes for /auth/error?error=<code>. The page shows a fixed message for
// each code and never shows text from the URL, so a crafted link cannot make
// the app display an attacker's message.

export const AUTH_ERROR = {
  invalidLink: "invalid_link",
  incompleteLink: "incomplete_link",
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR)[keyof typeof AUTH_ERROR];

export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  invalid_link:
    "This link is invalid or has expired. Request a new email and try again.",
  incomplete_link:
    "This link is incomplete. Open it again from your email, or request a new one.",
};

/** The message for a code from the URL, or null if the code is not known. */
export function authErrorMessage(code: string | undefined): string | null {
  return Object.hasOwn(AUTH_ERROR_MESSAGES, code ?? "")
    ? AUTH_ERROR_MESSAGES[code as AuthErrorCode]
    : null;
}
