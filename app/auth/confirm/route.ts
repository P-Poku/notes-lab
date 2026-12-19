import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

import { AUTH_ERROR } from "@/lib/auth-errors";

const DEFAULT_NEXT = "/notes";

/**
 * The path to go to after confirming, if it stays inside this app.
 * Anything else (an absolute URL, "//evil.com", "/\evil.com", a missing
 * value) falls back to /notes, so the link cannot send users to another site.
 */
function safeNextPath(next: string | null, origin: string): string {
  // Only plain paths: one leading slash, not followed by another slash or a
  // backslash (browsers read both as the start of another host).
  if (!next || !/^\/(?![/\\])/.test(next)) return DEFAULT_NEXT;

  // Resolve it against our own origin and check it did not leave it.
  try {
    const url = new URL(next, origin);
    if (url.origin !== origin) return DEFAULT_NEXT;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return DEFAULT_NEXT;
  }
}

const EMAIL_OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

function parseOtpType(value: string | null): EmailOtpType | null {
  return EMAIL_OTP_TYPES.find((type) => type === value) ?? null;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = parseOtpType(searchParams.get("type"));
  const next = safeNextPath(searchParams.get("next"), origin);

  if (token_hash && type) {
    const supabase = await createClient();

    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash,
    });
    if (!error) {
      // redirect user to the checked path inside this app (default /notes)
      redirect(next);
    }
    // The error page shows its own text for each code (see
    // app/auth/error/page.tsx); the raw message is only logged.
    console.error("Could not verify the email link:", error);
    redirect(`/auth/error?error=${AUTH_ERROR.invalidLink}`);
  }

  redirect(`/auth/error?error=${AUTH_ERROR.incompleteLink}`);
}
