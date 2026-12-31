"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from "lucide-react";
import { SPRING_BOUNDS, type SpringParameters } from "@/lib/physics/spring";
import type { SpringDisplaySettings } from "@/lib/lab/spring-lab";

interface SpringParameterPanelProps {
  readonly parameters: SpringParameters;
  readonly dampingRatio: number;
  readonly display: SpringDisplaySettings;
  readonly mobileOpen: boolean;
  readonly onMobileOpenChange: (open: boolean) => void;
  readonly onParameterChange: (field: keyof SpringParameters, value: number) => void;
  readonly onDampingRatioChange: (zeta: number) => void;
  readonly onResetParameters: () => void;
  readonly onToggleDisplay: (key: keyof SpringDisplaySettings) => void;
  readonly onValidationChange: (hasError: boolean) => void;
}

const FIELDS: readonly {
  readonly key: keyof SpringParameters;
  readonly label: string;
  readonly unit: string;
  readonly step: number;
}[] = [
  { key: "mass", label: "Mass (m)", unit: "kg", step: 0.1 },
  { key: "springConstant", label: "Stiffness (k)", unit: "N/m", step: 1 },
  { key: "initialDisplacement", label: "Initial x₀", unit: "m", step: 0.05 },
  { key: "initialVelocity", label: "Initial v₀", unit: "m/s", step: 0.1 },
  { key: "dampingCoefficient", label: "Damping (c)", unit: "N·s/m", step: 0.1 },
];

const TOGGLES: readonly { key: keyof SpringDisplaySettings; label: string }[] = [
  { key: "velocityVector", label: "Velocity vector (v)" },
  { key: "springForceVector", label: "Spring force (Fₛ = −kx)" },
  { key: "dampingForceVector", label: "Damping force (−cv)" },
  { key: "netForceVector", label: "Net force (Fₙₑₜ)" },
  { key: "equilibriumMarker", label: "Equilibrium marker" },
  { key: "displacementAnnotation", label: "Displacement label" },
  { key: "amplitudeEnvelope", label: "Decay envelope (graphs)" },
];

export function SpringParameterPanel({
  parameters,
  dampingRatio,
  display,
  mobileOpen,
  onMobileOpenChange,
  onParameterChange,
  onDampingRatioChange,
  onResetParameters,
  onToggleDisplay,
  onValidationChange,
}: SpringParameterPanelProps) {
  const [drafts, setDrafts] = useState<Partial<Record<keyof SpringParameters, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<keyof SpringParameters, string>>>({});

  const updateErrors = (next: Partial<Record<keyof SpringParameters, string>>) => {
    setErrors(next);
    onValidationChange(Object.values(next).some(Boolean));
  };

  const handleTextChange = (key: keyof SpringParameters, raw: string) => {
    setDrafts((prev) => ({ ...prev, [key]: raw }));
    const bounds = SPRING_BOUNDS[key];

    if (raw.trim() === "" || raw.trim() === "-" || raw.trim() === ".") {
      updateErrors({ ...errors, [key]: `Enter ${bounds.min}–${bounds.max} ${bounds.unit}.` });
      return;
    }

    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      updateErrors({ ...errors, [key]: "Must be a finite number." });
      return;
    }
    if (parsed < bounds.min || parsed > bounds.max) {
      updateErrors({ ...errors, [key]: `Range: ${bounds.min}–${bounds.max} ${bounds.unit}.` });
      return;
    }

    const next = { ...errors };
    delete next[key];
    updateErrors(next);
    onParameterChange(key, parsed);
  };

  const handleBlur = (key: keyof SpringParameters) => {
    if (!errors[key]) {
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Spring setup
        </span>
        <button
          type="button"
          data-testid="spring-defaults"
          onClick={(e) => {
            e.preventDefault();
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
            setDrafts({});
            setErrors({});
            onValidationChange(false);
            onResetParameters();
          }}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Defaults
        </button>
      </div>

      <div className="space-y-3.5">
        {FIELDS.map(({ key, label, unit, step }) => {
          const bounds = SPRING_BOUNDS[key];
          const val = parameters[key];
          const inputVal = drafts[key] ?? (Number.isInteger(val) ? String(val) : String(Number(val.toFixed(4))));
          const error = errors[key];
          const exceedsSlider = val > bounds.sliderMax || val < bounds.sliderMin;

          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`spring-${key}`} className="text-xs font-medium text-[var(--text-primary)]">
                  {label}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id={`spring-${key}`}
                    type="number"
                    step={step}
                    min={bounds.min}
                    max={bounds.max}
                    value={inputVal}
                    onChange={(e) => handleTextChange(key, e.target.value)}
                    onBlur={() => handleBlur(key)}
                    aria-invalid={Boolean(error)}
                    className={`w-20 rounded-md border px-2 py-1 text-right font-[family-name:var(--font-mono)] text-xs tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                      error
                        ? "border-red-400 bg-red-50 text-red-900"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-primary)]"
                    }`}
                  />
                  <span className="w-11 text-[10.5px] text-[var(--text-secondary)]">{unit}</span>
                </div>
              </div>

              <input
                type="range"
                aria-label={`${label} slider`}
                min={bounds.sliderMin}
                max={bounds.sliderMax}
                step={step}
                value={Math.min(Math.max(val, bounds.sliderMin), bounds.sliderMax)}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setDrafts((prev) => {
                    const next = { ...prev };
                    delete next[key];
                    return next;
                  });
                  const nextErr = { ...errors };
                  delete nextErr[key];
                  updateErrors(nextErr);
                  onParameterChange(key, v);
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)]"
              />

              {error ? (
                <p className="text-[11px] text-red-600">{error}</p>
              ) : exceedsSlider ? (
                <p className="text-[10px] text-[var(--text-secondary)]">
                  Beyond slider ({bounds.sliderMin}–{bounds.sliderMax} {unit}); numeric value active.
                </p>
              ) : null}
            </div>
          );
        })}

        {/* Synchronized damping ratio quick slider */}
        <div className="space-y-1 border-t border-[var(--border)] pt-3">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="spring-zeta-slider" className="font-medium text-[var(--text-primary)]">
              Damping ratio (ζ)
            </label>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[var(--accent)]">
              {dampingRatio.toFixed(2)}
            </span>
          </div>
          <input
            id="spring-zeta-slider"
            type="range"
            min={0}
            max={3}
            step={0.05}
            value={Math.min(3, Math.max(0, dampingRatio))}
            onChange={(e) => onDampingRatioChange(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)]"
          />
        </div>
      </div>

      {/* Display toggles */}
      <div className="border-t border-[var(--border)] pt-3.5">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Display & vectors
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {TOGGLES.map((t) => (
            <label
              key={t.key}
              className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs text-[var(--text-primary)] hover:bg-[var(--bg)]"
            >
              <span>{t.label}</span>
              <input
                type="checkbox"
                checked={display[t.key]}
                onChange={() => onToggleDisplay(t.key)}
                className="h-3.5 w-3.5 rounded border-slate-300 accent-[var(--accent)]"
              />
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <aside className="w-full shrink-0 lg:w-[290px]">
      <div className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <button
          type="button"
          onClick={() => onMobileOpenChange(!mobileOpen)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-[var(--text-primary)] lg:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Parameters & damping
          </span>
          {mobileOpen ? (
            <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
          )}
        </button>

        <div className={`${mobileOpen ? "block" : "hidden"} border-t border-[var(--border)] p-4 lg:block lg:border-t-0`}>
          {content}
        </div>
      </div>
    </aside>
  );
}
