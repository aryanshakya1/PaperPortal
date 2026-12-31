"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  PENDULUM_BOUNDS,
  type PendulumParameters,
} from "@/lib/physics/pendulum";
import type { PendulumDisplaySettings } from "@/lib/lab/pendulum-lab";
import type { EnvironmentId } from "@/lib/lab/projectile-lab";

interface PendulumParameterPanelProps {
  readonly parameters: PendulumParameters;
  readonly environment: EnvironmentId;
  readonly display: PendulumDisplaySettings;
  readonly mobileOpen: boolean;
  readonly onMobileOpenChange: (open: boolean) => void;
  readonly onParameterChange: (field: keyof PendulumParameters, value: number) => void;
  readonly onResetParameters: () => void;
  readonly onToggleDisplay: (key: keyof PendulumDisplaySettings) => void;
  readonly onValidationChange: (hasError: boolean) => void;
}

const PARAM_FIELDS: readonly {
  readonly key: "length" | "releaseAngle" | "mass" | "gravity";
  readonly label: string;
  readonly unit: string;
  readonly step: number;
}[] = [
  { key: "length", label: "String length", unit: "m", step: 0.05 },
  { key: "releaseAngle", label: "Release angle", unit: "°", step: 1 },
  { key: "mass", label: "Bob mass", unit: "kg", step: 0.1 },
  { key: "gravity", label: "Gravity", unit: "m/s²", step: 0.01 },
];

const DISPLAY_TOGGLES: readonly {
  readonly key: keyof PendulumDisplaySettings;
  readonly label: string;
}[] = [
  { key: "velocityVector", label: "Velocity vector (v)" },
  { key: "weightVector", label: "Weight (mg)" },
  { key: "tensionVector", label: "String tension (T)" },
  { key: "restoringForceVector", label: "Restoring force (−mg sin θ)" },
  { key: "smallAngleOverlay", label: "Small-angle overlay" },
  { key: "motionPath", label: "Circular path arc" },
  { key: "angleAnnotation", label: "Angle annotation" },
  { key: "lengthAnnotation", label: "Length annotation" },
];

export function PendulumParameterPanel({
  parameters,
  environment,
  display,
  mobileOpen,
  onMobileOpenChange,
  onParameterChange,
  onResetParameters,
  onToggleDisplay,
  onValidationChange,
}: PendulumParameterPanelProps) {
  const [drafts, setDrafts] = useState<Partial<Record<"length" | "releaseAngle" | "mass" | "gravity", string>>>({});
  const [errors, setErrors] = useState<Partial<Record<"length" | "releaseAngle" | "mass" | "gravity", string>>>({});

  const updateErrorState = (
    nextErrors: Partial<Record<"length" | "releaseAngle" | "mass" | "gravity", string>>
  ) => {
    setErrors(nextErrors);
    onValidationChange(Object.values(nextErrors).some(Boolean));
  };

  const handleTextChange = (
    key: "length" | "releaseAngle" | "mass" | "gravity",
    raw: string
  ) => {
    setDrafts((prev) => ({ ...prev, [key]: raw }));
    const bounds = PENDULUM_BOUNDS[key];

    if (raw.trim() === "" || raw.trim() === "-" || raw.trim() === ".") {
      updateErrorState({ ...errors, [key]: `Enter a value between ${bounds.min} and ${bounds.max} ${bounds.unit}.` });
      return;
    }

    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      updateErrorState({ ...errors, [key]: "Must be a finite number." });
      return;
    }
    if (parsed < bounds.min || parsed > bounds.max) {
      updateErrorState({ ...errors, [key]: `Allowed range: ${bounds.min}–${bounds.max} ${bounds.unit}.` });
      return;
    }

    const nextErrors = { ...errors };
    delete nextErrors[key];
    updateErrorState(nextErrors);
    onParameterChange(key, parsed);
  };

  const handleBlur = (key: "length" | "releaseAngle" | "mass" | "gravity") => {
    if (!errors[key]) {
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleReset = () => {
    setDrafts({});
    updateErrorState({});
    onResetParameters();
  };

  const content = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Pendulum setup
        </span>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Defaults
        </button>
      </div>

      <div className="space-y-3.5">
        {PARAM_FIELDS.map(({ key, label, unit, step }) => {
          const bounds = PENDULUM_BOUNDS[key];
          const val = parameters[key];
          const inputVal = drafts[key] ?? String(val);
          const error = errors[key];
          const exceedsSlider = val > bounds.sliderMax || val < bounds.sliderMin;

          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`pend-${key}`}
                  className="text-xs font-medium text-[var(--text-primary)]"
                >
                  {label}
                  {key === "gravity" && environment !== "custom" && (
                    <span className="ml-1.5 text-[10px] font-normal uppercase text-[var(--text-secondary)]">
                      ({environment})
                    </span>
                  )}
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id={`pend-${key}`}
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
                  <span className="w-9 text-[11px] text-[var(--text-secondary)]">{unit}</span>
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
                  const nextErrors = { ...errors };
                  delete nextErrors[key];
                  updateErrorState(nextErrors);
                  onParameterChange(key, v);
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)]"
              />

              {error ? (
                <p className="text-[11px] text-red-600">{error}</p>
              ) : exceedsSlider ? (
                <p className="text-[10px] text-[var(--text-secondary)]">
                  Exceeds slider range ({bounds.sliderMin}–{bounds.sliderMax} {unit}); numeric value active.
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Display & Vector toggles */}
      <div className="border-t border-[var(--border)] pt-3.5">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Display & vectors
        </p>
        <div className="grid grid-cols-1 gap-1.5">
          {DISPLAY_TOGGLES.map((t) => (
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
      {/* Mobile collapsible header */}
      <div className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <button
          type="button"
          onClick={() => onMobileOpenChange(!mobileOpen)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-[var(--text-primary)] lg:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
            Parameters & vectors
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
