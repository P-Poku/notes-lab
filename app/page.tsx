import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

// Reads the session cookie, so it renders inside Suspense. This only decides
// which buttons to show; /notes still verifies the session with the Supabase
// Auth server (requireUser) before it loads.
async function LandingActions() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data?.claims) {
    return (
      <Button asChild size="lg" className="px-6">
        <Link href="/notes">
          Go to your notes
          <ArrowRight aria-hidden />
        </Link>
      </Button>
    );
  }

  return (
    <>
      <Button asChild size="lg" className="px-6">
        <Link href="/auth/sign-up">Sign up</Link>
      </Button>
      <Button asChild size="lg" variant="outline" className="px-6">
        <Link href="/auth/login">Sign in</Link>
      </Button>
    </>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-6 py-24">
        <div className="max-w-xl text-center">
          <h1 className="text-4xl font-semibold sm:text-5xl">Notes Lab</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Write notes, sort them into collections and tags, and find any of
            them in seconds with search.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Built during the Building with AI agents course.
          </p>
          <div className="mt-10 flex min-h-10 flex-wrap justify-center gap-3">
            <Suspense>
              <LandingActions />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
