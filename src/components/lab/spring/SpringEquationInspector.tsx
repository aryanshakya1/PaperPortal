"use client";

import { useMemo } from "react";
import type {
  SpringParameters,
  SpringPredictions,
  SpringState,
} from "@/lib/physics/spring";
import {
  buildSpringEquationEntries,
  type SpringEquationSection,
} from "@/lib/discovery/spring-equations";
import { formatScientific } from "@/lib/lab/projectile-lab";
import { EquationCard } from "@/components/lab/equations/EquationCard";

interface SpringEquationInspectorProps {
  readonly parameters: SpringParameters;
  readonly predictions: SpringPredictions;
  readonly currentState: SpringState;
}

const SECTIONS: readonly { id: SpringEquationSection; title: string; subtitle: string }[] = [
  { id: "governing", title: "Governing forces", subtitle: "Hooke's law elastic force, viscous damping, and Newton's second law." },
  { id: "natural", title: "Natural oscillation", subtitle: "Ideal undamped angular frequency, period, and frequency." },
  { id: "damping", title: "Damping classification", subtitle: "Critical damping coefficient and active damping ratio." },
  { id: "solution", title: "Active analytical solution", subtitle: "Exact closed-form displacement for the currently active regime." },
  { id: "energy", title: "Energy & dissipation", subtitle: "Kinetic, elastic potential, and thermal energy transferred in the damper." },
];

export function SpringEquationInspector({
  parameters,
  predictions,
  currentState,
}: SpringEquationInspectorProps) {
  const entries = useMemo(
    () => buildSpringEquationEntries(parameters, predictions, currentState),
    [parameters, predictions, currentState]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-slate-700">
        <div className="space-y-0.5">
          <p>
            Active regime:{" "}
            <strong className="font-semibold text-[var(--text-primary)]">{predictions.regimeLabel}</strong>{" "}
            (ζ = {formatScientific(predictions.dampingRatio)}). Horizontal linear spring-mass-damper model.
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
                <EquationCard key={entry.id} entry={{ ...entry, section: "kinematics" }} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
