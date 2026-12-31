"use client";

import { useMemo } from "react";
import type {
  ProjectileParameters,
  ProjectileState,
  ProjectileSummary,
} from "@/lib/physics";
import {
  buildEquationEntries,
  type EquationSection,
} from "@/lib/discovery/equations";
import { formatScientific } from "@/lib/lab/projectile-lab";
import { EquationCard } from "@/components/lab/equations/EquationCard";

interface EquationInspectorProps {
  readonly parameters: ProjectileParameters;
  readonly summary: ProjectileSummary;
  readonly currentState: ProjectileState;
}

const SECTIONS: readonly { id: EquationSection; title: string; subtitle: string }[] = [
  {
    id: "predictions",
    title: "Flight predictions",
    subtitle: "Whole-flight analytical results derived from your launch parameters.",
  },
  {
    id: "kinematics",
    title: "Position & velocity at t",
    subtitle: "Instantaneous values synchronized with the active simulation timeline.",
  },
  {
    id: "launch",
    title: "Launch components",
    subtitle: "Horizontal and vertical components of the initial launch vector.",
  },
  {
    id: "energy",
    title: "Mechanical energy",
    subtitle: "Kinetic, potential (y = 0 reference), and conserved total energy.",
  },
];

export function EquationInspector({
  parameters,
  summary,
  currentState,
}: EquationInspectorProps) {
  const entries = useMemo(
    () => buildEquationEntries(parameters, summary, currentState),
    [parameters, summary, currentState]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-slate-700">
        <div className="space-y-0.5">
          <p>
            Equations assume constant positive gravity (<strong className="font-semibold text-[var(--text-primary)]">{formatScientific(parameters.gravity)} m/s²</strong>) and zero air resistance.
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
                <EquationCard key={entry.id} entry={entry} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
