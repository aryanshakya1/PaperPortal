"use client";

import { useEffect, useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  PROJECTILE_BOUNDS,
  validateProjectileParameters,
  type ProjectileParameters,
} from "@/lib/physics";
import type { DisplaySettings, EnvironmentId } from "@/lib/lab/projectile-lab";

type FieldKey = keyof ProjectileParameters;

interface FieldConfig {
  readonly key: FieldKey;
  readonly label: string;
  readonly unit: string;
  readonly sliderMin: number;
  readonly sliderMax: number;
  readonly sliderStep: number;
  readonly inputStep: string;
}

const FIELD_CONFIGS: readonly FieldConfig[] = [
  {
    key: "initialVelocity",
    label: "Initial velocity",
    unit: "m/s",
    sliderMin: 0,
    sliderMax: 100,
    sliderStep: 0.5,
    inputStep: "any",
  },
  {
    key: "launchAngle",
    label: "Launch angle",
    unit: "°",
    sliderMin: PROJECTILE_BOUNDS.launchAngle.min,
    sliderMax: PROJECTILE_BOUNDS.launchAngle.max,
    sliderStep: 1,
    inputStep: "any",
  },
  {
    key: "initialHeight",
    label: "Initial height",
    unit: "m",
    sliderMin: 0,
    sliderMax: 200,
    sliderStep: 1,
    inputStep: "any",
  },
  {
    key: "mass",
    label: "Mass",
    unit: "kg",
    sliderMin: 0.1,
    sliderMax: 50,
    sliderStep: 0.1,
    inputStep: "any",
  },
  {
    key: "gravity",
    label: "Gravity",
    unit: "m/s²",
    sliderMin: PROJECTILE_BOUNDS.gravity.min,
    sliderMax: 30,
    sliderStep: 0.01,
    inputStep: "any",
  },
];

const DISPLAY_TOGGLES: readonly { key: keyof DisplaySettings; label: string }[] = [
  { key: "predictedTrajectory", label: "Predicted trajectory" },
  { key: "motionTrail", label: "Completed motion trail" },
  { key: "coordinateGrid", label: "Coordinate grid" },
  { key: "apexMarker", label: "Apex marker" },
  { key: "landingMarker", label: "Landing marker" },
  { key: "velocityVector", label: "Velocity vector" },
  { key: "velocityComponents", label: "Velocity components (vx, vy)" },
  { key: "gravityVector", label: "Gravity vector (g)" },
  { key: "environmentArtwork", label: "Environment artwork" },
];

function formatDraftValue(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

interface ParameterPanelProps {
  readonly parameters: ProjectileParameters;
  readonly environment: EnvironmentId;
  readonly display: DisplaySettings;
  readonly mobileOpen?: boolean;
  readonly onMobileOpenChange?: (open: boolean) => void;
  readonly onParameterChange: (field: FieldKey, value: number) => void;
  readonly onResetParameters: () => void;
  readonly onToggleDisplay: (key: keyof DisplaySettings) => void;
  readonly onValidationChange: (hasError: boolean) => void;
}

export function ParameterPanel({
  parameters,
  environment,
  display,
  mobileOpen: controlledMobileOpen,
  onMobileOpenChange,
  onParameterChange,
  onResetParameters,
  onToggleDisplay,
  onValidationChange,
}: ParameterPanelProps) {
  // Store draft strings only while a field has invalid/in-progress input.
  // Committed values always derive directly from `parameters` (no effect syncing needed).
  const [drafts, setDrafts] = useState<Partial<Record<FieldKey, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [displayOpen, setDisplayOpen] = useState(false);
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);

  const mobileOpen = controlledMobileOpen ?? internalMobileOpen;
  const setMobileOpen = (next: boolean) => {
    setInternalMobileOpen(next);
    onMobileOpenChange?.(next);
  };

  useEffect(() => {
    const hasError = Object.values(errors).some(Boolean);
    onValidationChange(hasError);
  }, [errors, onValidationChange]);

  const handleDraftChange = (field: FieldKey, raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === "") {
      const bounds = PROJECTILE_BOUNDS[field];
      setDrafts((prev) => ({ ...prev, [field]: raw }));
      setErrors((prev) => ({
        ...prev,
        [field]: `Enter a value (${bounds.min}–${bounds.max} ${bounds.unit}).`,
      }));
      return;
    }

    const parsed = Number(trimmed);
    const result = validateProjectileParameters({
      ...parameters,
      [field]: parsed,
    });

    if (!result.success) {
      const fieldError = result.errors.find((e) => e.field === field);
      setDrafts((prev) => ({ ...prev, [field]: raw }));
      setErrors((prev) => ({
        ...prev,
        [field]: fieldError ? fieldError.message : "Invalid value.",
      }));
      return;
    }

    setDrafts((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

    onParameterChange(field, result.data[field]);
  };

  const handleSliderChange = (field: FieldKey, value: number) => {
    setDrafts((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    onParameterChange(field, value);
  };

  const handleReset = () => {
    setDrafts({});
    setErrors({});
    onResetParameters();
  };

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <aside
      aria-label="Experiment parameters and display settings"
      className="w-full shrink-0 lg:w-[292px] xl:w-[308px]"
    >
      <div className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        {/* Panel header / mobile toggle */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <button
            type="button"
            className="flex flex-1 items-center justify-between gap-2 text-left lg:pointer-events-none"
            aria-expanded={mobileOpen}
            aria-controls="lab-parameters-body"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
              <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              Parameters
              {errorCount > 0 && (
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">
                  {errorCount} invalid
                </span>
              )}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--text-secondary)] transition-transform lg:hidden ${
                mobileOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="ml-2 inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            title="Restore default Earth parameters"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Defaults
          </button>
        </div>

        {/* Body (always visible on lg+, collapsible on mobile) */}
        <div
          id="lab-parameters-body"
          className={`${mobileOpen ? "block" : "hidden"} lg:block`}
        >
          <div className="space-y-4 p-4">
            {FIELD_CONFIGS.map((config) => {
              const bounds = PROJECTILE_BOUNDS[config.key];
              const fieldError = errors[config.key];
              const sliderValue = Math.min(
                Math.max(parameters[config.key], config.sliderMin),
                config.sliderMax
              );
              const isAboveSlider = parameters[config.key] > config.sliderMax;

              return (
                <div key={config.key}>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`param-${config.key}`}
                      className="text-xs font-medium text-[var(--text-primary)]"
                    >
                      {config.label}
                      {config.key === "gravity" && environment === "custom" && (
                        <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                          Custom
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        id={`param-${config.key}-num`}
                        type="number"
                        inputMode="decimal"
                        step={config.inputStep}
                        min={bounds.min}
                        max={bounds.max}
                        value={drafts[config.key] ?? formatDraftValue(parameters[config.key])}
                        onChange={(e) => handleDraftChange(config.key, e.target.value)}
                        aria-label={`${config.label} value in ${config.unit}`}
                        aria-invalid={Boolean(fieldError)}
                        aria-describedby={fieldError ? `err-${config.key}` : undefined}
                        className={`h-7 w-[74px] rounded-md border bg-[var(--bg)] px-2 text-right font-[family-name:var(--font-mono)] text-xs font-medium tabular-nums text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 ${
                          fieldError
                            ? "border-red-400 focus-visible:ring-red-400"
                            : "border-[var(--border)] focus-visible:ring-[var(--accent)]"
                        }`}
                      />
                      <span className="w-[34px] font-[family-name:var(--font-mono)] text-[11px] text-[var(--text-secondary)]">
                        {config.unit}
                      </span>
                    </div>
                  </div>

                  <input
                    id={`param-${config.key}`}
                    type="range"
                    min={config.sliderMin}
                    max={config.sliderMax}
                    step={config.sliderStep}
                    value={sliderValue}
                    onChange={(e) => handleSliderChange(config.key, Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
                  />

                  <div className="mt-1 flex justify-between font-[family-name:var(--font-mono)] text-[10px] text-slate-400">
                    <span>{bounds.min}</span>
                    {isAboveSlider ? (
                      <span className="font-medium text-[var(--accent)]">
                        Above slider · input max {bounds.max}
                      </span>
                    ) : config.sliderMax < bounds.max ? (
                      <span>
                        {config.sliderMax} (input max {bounds.max})
                      </span>
                    ) : (
                      <span>{config.sliderMax}</span>
                    )}
                  </div>

                  {fieldError && (
                    <p
                      id={`err-${config.key}`}
                      role="alert"
                      className="mt-1 text-[11px] leading-snug text-red-600"
                    >
                      {fieldError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Collapsible display settings */}
          <div className="border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => setDisplayOpen((prev) => !prev)}
              aria-expanded={displayOpen}
              aria-controls="display-settings-list"
              className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
            >
              <span>Display settings</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${displayOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {displayOpen && (
              <div
                id="display-settings-list"
                className="space-y-1.5 border-t border-[var(--border)] bg-[var(--bg)]/60 px-4 py-3"
              >
                {DISPLAY_TOGGLES.map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-md py-1 text-xs text-[var(--text-primary)] select-none"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={display[item.key]}
                      onChange={() => onToggleDisplay(item.key)}
                      className="h-4 w-4 rounded border-slate-300 text-[var(--accent)] accent-[var(--accent)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
