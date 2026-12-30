import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronRight } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { ButtonLink } from "@/components/ui/Button";

export function ScannerHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg p-1 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            aria-label="Back to PaperPortal homepage"
          >
            <ArrowLeft className="h-4 w-4 sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline-flex">
              <Logo size="sm" />
            </span>
          </Link>

          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-300 sm:block" aria-hidden="true" />

          <span className="truncate font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
            Scan a sketch
          </span>
        </div>

        <ButtonLink href="/lab/projectile" variant="secondary" size="sm">
          <span className="hidden sm:inline">Open laboratory</span>
          <span className="sm:hidden">Open lab</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </ButtonLink>
      </div>
    </header>
  );
}
