"use client";

import { Check } from "lucide-react";
import { PROJECTILE_BOUNDS } from "@/lib/physics";
import { PENDULUM_BOUNDS } from "@/lib/physics/pendulum";
import { SPRING_BOUNDS } from "@/lib/physics/spring";
import type {
  ParameterKey,
  ParameterSource,
  PendulumParameterKey,
  SpringParameterKey,
} from "@/lib/recognition/types";
import { ParameterSourceBadge } from "@/components/scanner/ParameterSourceBadge";

type ReviewFieldKey = ParameterKey | PendulumParameterKey | SpringParameterKey;

interface ParameterReviewFieldProps {
  readonly fieldKey: ReviewFieldKey;
  readonly label: string;
  readonly unit: string;
  readonly draftValue: string;
  readonly source: ParameterSource;
  readonly note: string | null;
  readonly issue: string | null;
  readonly confirmed: boolean;
  readonly needsConfirmation: boolean;
  readonly onChange: (value: string) => void;
  readonly onConfirm: () => void;
}

function getBounds(fieldKey: ReviewFieldKey): { min: number; max: number } {
  if (fieldKey === "length" || fieldKey === "releaseAngle") {
    return PENDULUM_BOUNDS[fieldKey];
  }
  if (
    fieldKey === "springConstant" ||
    fieldKey === "initialDisplacement" ||
    fieldKey === "dampingCoefficient"
  ) {
    return SPRING_BOUNDS[fieldKey];
  }
  return PROJECTILE_BOUNDS[fieldKey];
}

export function ParameterReviewField({
  fieldKey,
  label,
  unit,
  draftValue,
  source,
  note,
  issue,
  confirmed,
  needsConfirmation,
  onChange,
  onConfirm,
}: ParameterReviewFieldProps) {
  const bounds = getBounds(fieldKey);
  const hasBorderIssue =
    source === "missing" || (source === "uncertain" && !confirmed) || Boolean(issue);

  return (
    <div
      className={`rounded-[12px] border p-3 transition-colors ${
        source === "missing"
          ? "border-red-200 bg-red-50/30"
          : source === "uncertain" && !confirmed
          ? "border-amber-200 bg-amber-50/30"
          : "border-[var(--border)] bg-[var(--bg)]/45"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={`review-${fieldKey}`}
          className="text-xs font-semibold text-[var(--text-primary)]"
        >
          {label}
        </label>
        <ParameterSourceBadge source={source} />
      </div>

      <div className="mt-2 flex items-center gap-2">
        <input
          id={`review-${fieldKey}`}
          type="number"
          inputMode="decimal"
          step="any"
          min={bounds.min}
          max={bounds.max}
          value={draftValue}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter value"
          aria-invalid={hasBorderIssue}
          className={`h-9 w-full rounded-lg border bg-white px-3 font-[family-name:var(--font-mono)] text-sm font-medium tabular-nums text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 ${
            hasBorderIssue
              ? "border-amber-300 focus-visible:ring-amber-400"
              : "border-[var(--border)] focus-visible:ring-[var(--accent)]"
          }`}
        />
        <span className="w-12 shrink-0 font-[family-name:var(--font-mono)] text-xs text-[var(--text-secondary)]">
          {unit}
        </span>

        {needsConfirmation && !confirmed && draftValue.trim() !== "" && (
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-xs font-medium text-amber-900 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Confirm
          </button>
        )}
      </div>

      {note && (
        <p className="mt-1.5 text-[11px] leading-snug text-[var(--text-secondary)]">
          {note}
        </p>
      )}
      {issue && (
        <p role="alert" className="mt-1 text-[11px] leading-snug text-red-600">
          {issue}
        </p>
      )}
    </div>
  );
}
