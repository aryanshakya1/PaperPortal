"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface PendulumAssumptionsModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function PendulumAssumptionsModal({
  open,
  onClose,
}: PendulumAssumptionsModalProps) {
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
      aria-labelledby="pendulum-assumptions-title"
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
              id="pendulum-assumptions-title"
              className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--text-primary)]"
            >
              Ideal Simple Pendulum Model
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Nonlinear differential equation solved with fixed-step RK4 integration.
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
              <li>Point-mass bob on a massless, inextensible string attached to a fixed pivot.</li>
              <li>Motion confined to a vertical plane with zero air drag, friction, or driving force.</li>
              <li>Constant gravitational acceleration; release angle restricted to −90°…+90°.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-[var(--text-primary)]">Sign convention & numerics</h3>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>θ = 0° points straight downward; positive θ swings right, negative θ swings left.</li>
              <li>Integrated via fixed-step 4th-order Runge-Kutta (d²θ/dt² = −(g/L) sin θ), independent of frame rate.</li>
              <li>Exact nonlinear period evaluated using the complete elliptic integral K(k) via AGM.</li>
              <li>Default observation window spans 5 ideal cycles; enable Loop for continuous playback.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-[var(--text-primary)]">Controls</h3>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>Drag the pendulum bob directly to pick a release angle and let go to swing from rest.</li>
              <li>Press <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">Space</kbd> to release/pause/resume and <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">R</kbd> to reset.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
