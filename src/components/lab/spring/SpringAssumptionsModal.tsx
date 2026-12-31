"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface SpringAssumptionsModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function SpringAssumptionsModal({ open, onClose }: SpringAssumptionsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="spring-assumptions-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[18px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="spring-assumptions-title"
              className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--text-primary)]"
            >
              Spring-Mass Oscillator Model
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Exact closed-form solution for m x″ + c x′ + k x = 0.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close model info"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-700">
          <div>
            <h3 className="font-semibold text-[var(--text-primary)]">Physical assumptions</h3>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>Horizontal, frictionless track with an ideal massless Hooke&apos;s-law spring.</li>
              <li>Linear viscous damper in parallel when c &gt; 0 (opposes velocity, not position).</li>
              <li>Gravity acts vertically and does not affect horizontal oscillation frequency.</li>
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-[var(--text-primary)]">Energy accounting</h3>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>E₀ = KE + PE + E_diss at all times; damped energy transfers into thermal energy in the damper.</li>
              <li>Evaluated analytically across undamped, underdamped, critically damped, and overdamped regimes.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
