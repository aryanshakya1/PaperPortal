"use client";

import { useMemo } from "react";
import type {
  PendulumParameters,
  PendulumPredictions,
  PendulumState,
} from "@/lib/physics/pendulum";
import {
  buildPendulumEquationEntries,
  type PendulumEquationSection,
} from "@/lib/discovery/pendulum-equations";
import { formatScientific } from "@/lib/lab/projectile-lab";
import { EquationCard } from "@/components/lab/equations/EquationCard";

interface PendulumEquationInspectorProps {
  readonly parameters: PendulumParameters;
  readonly predictions: PendulumPredictions;
  readonly currentState: PendulumState;
}

const SECTIONS: readonly { id: PendulumEquationSection; title: string; subtitle: string }[] = [
  {
    id: "governing",
    title: "Governing physics",
    subtitle: "Exact nonlinear restoring equation vs small-angle harmonic approximation.",
  },
  {
    id: "period",
    title: "Oscillation period",
    subtitle: "Complete elliptic integral exact period compared with the small-angle formula.",
  },
  {
    id: "kinematics",
    title: "Instantaneous motion",
    subtitle: "Speed and elevation synchronized with the RK4 simulation state.",
  },
  {
    id: "energy-forces",
    title: "Energy & forces",
    subtitle: "Mechanical energy balance, string tension, and tangential restoring force.",
  },
];

export function PendulumEquationInspector({
  parameters,
  predictions,
  currentState,
}: PendulumEquationInspectorProps) {
  const entries = useMemo(
    () => buildPendulumEquationEntries(parameters, predictions, currentState),
    [parameters, predictions, currentState]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-slate-700">
        <div className="space-y-0.5">
          <p>
            Equations assume an ideal frictionless pendulum with constant gravity (
            <strong className="font-semibold text-[var(--text-primary)]">
              {formatScientific(parameters.gravity)} m/s²
            </strong>
            ).
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Intermediate displayed values are rounded for readability; calculations retain full floating-point precision.
          </p>
        </div>
        <span className="shrink-0 font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
          t = {formatScientific(currentState.time)} s
        </span>
      </div>

      {SECTIONS.map((section) => {
        const items = entries.filter((e) => e.section === section.id);
        return (
          <section key={section.id} className="space-y-3">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-[var(--text-primary)]">
                {section.title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{section.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {items.map((entry) => (
                <EquationCard
                  key={entry.id}
                  entry={{ ...entry, section: "kinematics" }}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
