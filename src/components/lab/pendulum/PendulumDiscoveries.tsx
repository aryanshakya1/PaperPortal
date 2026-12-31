import { ArrowRight, Sparkles } from "lucide-react";
import {
  PENDULUM_DISCOVERIES,
  type PendulumDiscoveryId,
} from "@/lib/discovery/pendulum-discoveries";

interface PendulumDiscoveriesProps {
  readonly activeDiscoveryId: PendulumDiscoveryId | null;
  readonly onRunDiscovery: (id: PendulumDiscoveryId) => void;
}

export function PendulumDiscoveries({
  activeDiscoveryId,
  onRunDiscovery,
}: PendulumDiscoveriesProps) {
  return (
    <section
      aria-labelledby="pendulum-discoveries-heading"
      className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs"
    >
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
        <h2
          id="pendulum-discoveries-heading"
          className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]"
        >
          Physics discoveries
        </h2>
        <span className="text-xs text-[var(--text-secondary)]">
          — guided pendulum experiments
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
        {PENDULUM_DISCOVERIES.map((item) => {
          const active = activeDiscoveryId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onRunDiscovery(item.id)}
              className={`group flex flex-col rounded-[12px] border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-[var(--border)] bg-[var(--bg)]/60 hover:border-blue-300 hover:bg-white"
              }`}
            >
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                {item.title}
              </span>
              <span className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                {item.question}
              </span>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-[11px] font-medium text-[var(--accent)]">
                Try it
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
