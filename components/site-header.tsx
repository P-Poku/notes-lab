import { NotebookPen } from "lucide-react";
import Link from "next/link";

import { ThemeSwitcher } from "@/components/theme-switcher";

// The slim top bar shared by every page: the app name on the left, the theme
// switcher and any page-specific items (children) on the right.
export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-background px-4 sm:px-6">
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md text-sm font-semibold tracking-tight transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <NotebookPen aria-hidden className="size-4" />
        </span>
        Notes Lab
      </Link>
      <div className="flex min-w-0 items-center gap-2">
        {children}
        <ThemeSwitcher />
      </div>
    </header>
  );
}
