"use client";

import type { DampingRegime } from "@/lib/physics/spring";
import { DAMPING_PRESETS, type DampingPresetId } from "@/lib/lab/spring-lab";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface DampingPresetSelectorProps {
  readonly activeRegime: DampingRegime;
  readonly dampingRatio: number;
  readonly dampingCoefficient: number;
  readonly onSelect: (preset: DampingPresetId) => void;
}

export function DampingPresetSelector({
  activeRegime,
  dampingRatio,
  dampingCoefficient,
  onSelect,
}: DampingPresetSelectorProps) {
  const isExactPreset = (id: DampingPresetId, zeta: number | null): boolean => {
    if (zeta === null) return false;
    return Math.abs(dampingRatio - zeta) < 1e-4;
  };

  const anyExact = DAMPING_PRESETS.some((p) => isExactPreset(p.id, p.zeta));

  return (
    <div
      role="radiogroup"
      aria-label="Damping regime presets"
      className="grid grid-cols-3 gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xs sm:flex sm:flex-wrap sm:items-center"
    >
      {DAMPING_PRESETS.map((preset, idx) => {
        const selected =
          preset.id === "custom"
            ? !anyExact
            : isExactPreset(preset.id, preset.zeta);

        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={selected}
            title={preset.description}
            onClick={() => onSelect(preset.id)}
            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[9px] px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] sm:justify-start ${
              idx === 4 ? "col-span-2 sm:col-span-1" : ""
            } ${
              selected
                ? "bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent)]/40"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg)] hover:text-[var(--text-primary)]"
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: preset.color }}
              aria-hidden="true"
            />
            <span className="sm:hidden">{preset.shortLabel}</span>
            <span className="hidden sm:inline">{preset.label}</span>
            {preset.zeta !== null && (
              <span className="hidden font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-secondary)] md:inline">
                ζ={preset.zeta}
              </span>
            )}
          </button>
        );
      })}
      <span className="ml-auto hidden px-2 font-[family-name:var(--font-mono)] text-[11px] tabular-nums text-[var(--text-secondary)] xl:inline">
        {activeRegime} · c = {formatScientific(dampingCoefficient)} N·s/m
      </span>
    </div>
  );
}
