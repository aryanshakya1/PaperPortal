import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

const footerLinks = [
  { label: "Experiments", href: "#experiments" },
  { label: "How it works", href: "#how-it-works" },
  { label: "About", href: "#about" },
  { label: "Projectile preview", href: "#simulation-preview" },
];

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <Link
              href="#top"
              className="inline-flex rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
            >
              <Logo size="sm" />
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
              From paper to possibility. An interactive physics laboratory for
              turning scientific diagrams into mathematically grounded simulations.
            </p>
          </div>

          <nav aria-label="Footer navigation">
            <ul className="flex flex-wrap gap-x-6 gap-y-2.5 text-sm font-medium text-[var(--text-secondary)]">
              {footerLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between">
          <p>Built for Hackmas 2026 · PaperPortal (Phase 01)</p>
          <p>
            Preview uses idealized 2D kinematics (g = 9.81 m/s², y₀ = 0 m, no air resistance).
          </p>
        </div>
      </div>
    </footer>
  );
}
