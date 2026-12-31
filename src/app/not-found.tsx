import Link from "next/link";
import { ArrowLeft, Camera, FlaskConical } from "lucide-react";
import { Logo } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] px-4 py-16 text-center">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <Logo size="md" />
        </div>
        <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          404 — Page not found
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-[var(--text-primary)]">
          This experiment isn&apos;t here
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          The page you&apos;re looking for may have moved or doesn&apos;t exist. Head back to the
          homepage, scan a sketch, or jump straight into a lab.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
          <Link
            href="/scan"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            Scan a sketch
          </Link>
        </div>

        <div className="mt-6 border-t border-[var(--border)] pt-4">
          <p className="mb-2.5 flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            Available laboratories
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-xs font-medium">
            <Link
              href="/lab/projectile"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              Projectile Motion
            </Link>
            <Link
              href="/lab/pendulum"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              Simple Pendulum
            </Link>
            <Link
              href="/lab/spring"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
            >
              Spring-Mass
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
