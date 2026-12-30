"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface ModelAssumptionsModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

const assumptions = [
  "Gravitational acceleration is constant and points straight downward.",
  "Air resistance, wind, spin, and aerodynamic lift are ignored.",
  "Ground is modeled as a flat horizontal reference plane at y = 0 m.",
  "The projectile is modeled as a point mass with no bouncing after impact.",
  "Simulation stops at the instantaneous pre-collision impact state.",
  "Mass does not change an ideal projectile trajectory, but scales kinetic and potential energy.",
  "Planetary gravity values are approximate educational reference magnitudes.",
  "Jupiter is a gas giant — its simulation uses an idealized reference plane rather than a solid surface.",
];

const legend = [
  { color: "#38BDF8", label: "Predicted trajectory" },
  { color: "#67E8F9", label: "Completed motion trail" },
  { color: "#F97316", label: "Projectile" },
  { color: "#FBBF24", label: "Velocity vector (v)" },
  { color: "#F87171", label: "Gravity / acceleration (g)" },
  { color: "#2DD4BF", label: "Apex marker (H max)" },
];

export function ModelAssumptionsModal({ open, onClose }: ModelAssumptionsModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="model-assumptions-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <h2
            id="model-assumptions-title"
            className="font-[family-name:var(--font-display)] text-base font-semibold text-[var(--text-primary)]"
          >
            Model assumptions &amp; legend
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            aria-label="Close model info dialog"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-5 py-4 text-sm text-[var(--text-secondary)]">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Idealized Physics Model
            </h3>
            <ul className="space-y-1.5 leading-relaxed">
              {assumptions.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              Canvas Legend
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {legend.map((entry) => (
                <div key={entry.label} className="flex items-center gap-2 text-xs text-[var(--text-primary)]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: entry.color }}
                    aria-hidden="true"
                  />
                  <span>{entry.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">Shortcuts:</span>{" "}
            <kbd className="rounded border border-[var(--border)] bg-white px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px]">
              Space
            </kbd>{" "}
            play/pause ·{" "}
            <kbd className="rounded border border-[var(--border)] bg-white px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px]">
              R
            </kbd>{" "}
            reset playback ·{" "}
            <kbd className="rounded border border-[var(--border)] bg-white px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[11px]">
              Esc
            </kbd>{" "}
            exit fullscreen
          </div>
        </div>
      </div>
    </div>
  );
}
