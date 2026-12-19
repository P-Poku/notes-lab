// Server-side session check for signed-in-only pages and Server Actions.
//
// getUser() sends the session to the Supabase Auth server and returns the
// user only if the server accepts it. Do not use getSession() here: it reads
// the cookie without checking it. See docs/supabase-js-auth-getuser.md.

import "server-only";

import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export const SIGN_IN_PATH = "/auth/login";

/**
 * The signed-in user, verified with the Supabase Auth server.
 * Redirects to the sign-in page if there is no valid session.
 * redirect() throws, so do not call this inside a try/catch.
 */
export async function requireUser(): Promise<User> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) redirect(SIGN_IN_PATH);
  return user;
}
