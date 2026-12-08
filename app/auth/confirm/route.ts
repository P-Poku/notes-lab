import { createClient } from "@/lib/supabase/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { type NextRequest } from "next/server";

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

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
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
    } else {
      // redirect the user to an error page with some instructions
      redirect(`/auth/error?error=${error?.message}`);
    }
  }

  // redirect the user to an error page with some instructions
  redirect(`/auth/error?error=No token hash or type`);
}
