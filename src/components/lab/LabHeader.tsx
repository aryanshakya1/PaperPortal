"use client";

import Link from "next/link";
import { ArrowLeft, ChevronRight, HelpCircle, Maximize2, Minimize2, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

interface LabHeaderProps {
  readonly title?: string;
  readonly isFullscreen: boolean;
  readonly onToggleFullscreen: () => void;
  readonly onOpenHelp: () => void;
  readonly onOpenTutor?: () => void;
  readonly tutorOpen?: boolean;
}

export function LabHeader({
  title = "Projectile Motion Lab",
  isFullscreen,
  onToggleFullscreen,
  onOpenHelp,
  onOpenTutor,
  tutorOpen = false,
}: LabHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5 lg:px-6">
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

          <ChevronRight
            className="hidden h-4 w-4 shrink-0 text-slate-300 sm:block"
            aria-hidden="true"
          />

          <div className="min-w-0">
            <h1 className="truncate font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)] sm:text-[15px]">
              {title}
            </h1>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {onOpenTutor && (
            <button
              type="button"
              onClick={onOpenTutor}
              data-testid="open-tutor-button"
              aria-pressed={tutorOpen}
              aria-label="Open Ask PaperPortal AI physics tutor"
              className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:px-3 ${
                tutorOpen
                  ? "border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700"
                  : "border-indigo-200 bg-indigo-50 text-indigo-700 hover:border-indigo-300 hover:bg-indigo-100"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Ask PaperPortal</span>
              <span className="sm:hidden">Tutor</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenHelp}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:px-3"
            aria-label="Model assumptions and controls help"
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Model info</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:px-3"
            aria-label={isFullscreen ? "Exit fullscreen mode" : "Enter fullscreen mode"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? "Exit" : "Fullscreen"}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
