"use client";

import { useEffect, useRef } from "react";
import { ENVIRONMENT_OPTIONS, type EnvironmentId } from "@/lib/lab/projectile-lab";

interface EnvironmentSelectorProps {
  readonly activeEnvironment: EnvironmentId;
  readonly activeGravity: number;
  readonly onSelect: (environment: EnvironmentId) => void;
}

function PlanetIcon({ id }: { readonly id: EnvironmentId }) {
  switch (id) {
    case "earth":
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="#1D4ED8" />
          <path d="M5 8c2-2 5-1 6 1s4 0 5-2a8 8 0 0 1-11 8c0-3 0-5 0-7Z" fill="#0D9488" />
        </svg>
      );
    case "moon":
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="#94A3B8" />
          <circle cx="7" cy="8" r="1.75" fill="#64748B" />
          <circle cx="13" cy="12" r="2.2" fill="#64748B" />
          <circle cx="12" cy="6.5" r="1" fill="#64748B" />
        </svg>
      );
    case "mars":
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="#C2410C" />
          <path d="M3 12c4-1 10 1 14-1" stroke="#7C2D12" strokeWidth="1.5" fill="none" />
          <circle cx="7.5" cy="7.5" r="1.5" fill="#9A3412" />
        </svg>
      );
    case "jupiter":
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="8" fill="#B45309" />
          <rect x="2.5" y="7" width="15" height="2" rx="1" fill="#FDE68A" fillOpacity="0.65" />
          <rect x="2.5" y="11" width="15" height="1.8" rx="0.9" fill="#92400E" fillOpacity="0.7" />
          <ellipse cx="12.5" cy="11.8" rx="2.4" ry="1.2" fill="#EA580C" />
        </svg>
      );
    case "custom":
      return (
        <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0" aria-hidden="true">
          <circle cx="10" cy="10" r="7.25" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="2.5 2" />
          <circle cx="10" cy="10" r="2.25" fill="#2563EB" />
        </svg>
      );
  }
}

export function EnvironmentSelector({
  activeEnvironment,
  activeGravity,
  onSelect,
}: EnvironmentSelectorProps) {
  const buttonRefs = useRef<Partial<Record<EnvironmentId, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const activeBtn = buttonRefs.current[activeEnvironment];
    if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
      activeBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }
  }, [activeEnvironment]);

  return (
    <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
      <div
        role="radiogroup"
        aria-label="Gravity environment"
        className="flex min-w-0 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ENVIRONMENT_OPTIONS.map((env) => {
          const isActive = env.id === activeEnvironment;
          const displayG = env.gravity !== null ? env.gravity.toFixed(2) : activeGravity.toFixed(2);

          return (
            <button
              key={env.id}
              ref={(el) => {
                buttonRefs.current[env.id] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onSelect(env.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-[10px] border px-3 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 ${
                isActive
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <PlanetIcon id={env.id} />
              <span className="text-xs font-semibold">{env.name}</span>
              <span className="font-[family-name:var(--font-mono)] text-[11px] tabular-nums opacity-80">
                {displayG}
              </span>
            </button>
          );
        })}
      </div>

      <p className="shrink-0 font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
        {activeEnvironment === "jupiter"
          ? "Idealized reference plane · m/s²"
          : "Gravity in m/s²"}
      </p>
    </div>
  );
}
