import {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  PROJECTILE_BOUNDS,
  type GravityPresetId,
} from "@/lib/physics";
import type { EnvironmentId } from "@/lib/lab/projectile-lab";
import {
  getExperimentTitle,
  isSupportedClassification,
  type NormalizedParameter,
  type NormalizedRecognition,
  type ParameterKey,
  type ParameterSource,
  type RawDiagramRecognition,
  type RecognizedMeasurement,
} from "./types";
import { normalizeMeasurementUnit } from "./units";

const FIELD_META: Readonly<Record<ParameterKey, { label: string; unit: string }>> = {
  initialVelocity: { label: "Initial velocity", unit: "m/s" },
  launchAngle: { label: "Launch angle", unit: "°" },
  initialHeight: { label: "Initial height", unit: "m" },
  gravity: { label: "Gravity", unit: "m/s²" },
  mass: { label: "Mass", unit: "kg" },
};

function resolveEnvironmentFromGravity(gravity: number | null): EnvironmentId {
  if (gravity === null || !Number.isFinite(gravity)) return "earth";
  const tol = 1e-2;
  if (Math.abs(gravity - GRAVITY_PRESETS.earth.gravity) <= tol) return "earth";
  if (Math.abs(gravity - GRAVITY_PRESETS.moon.gravity) <= tol) return "moon";
  if (Math.abs(gravity - GRAVITY_PRESETS.mars.gravity) <= tol) return "mars";
  if (Math.abs(gravity - GRAVITY_PRESETS.jupiter.gravity) <= tol) return "jupiter";
  return "custom";
}

function checkBounds(key: ParameterKey, value: number): string | null {
  const bounds = PROJECTILE_BOUNDS[key];
  if (!Number.isFinite(value)) {
    return `${FIELD_META[key].label} must be a finite number.`;
  }
  if (key === "launchAngle" && value < 0) {
    return `Downward launch angle (${Number(value.toFixed(1))}°) is not supported yet. Enter 0–90°.`;
  }
  if (value < bounds.min || value > bounds.max) {
    return `Out of supported range (${bounds.min}–${bounds.max} ${bounds.unit}).`;
  }
  return null;
}

function normalizeSingleMeasurement(
  key: ParameterKey,
  raw: RecognizedMeasurement
): NormalizedParameter {
  const meta = FIELD_META[key];

  if (raw.value === null || raw.status === "missing") {
    return {
      key,
      label: meta.label,
      targetUnit: meta.unit,
      value: null,
      source: "missing",
      originalValue: null,
      originalUnit: null,
      evidence: raw.evidence,
      converted: false,
      note: null,
      issue: `${meta.label} is required to run the simulation.`,
      requiresConfirmation: true,
    };
  }

  const conversion = normalizeMeasurementUnit(key, raw.value, raw.unit);

  if (!conversion.success) {
    return {
      key,
      label: meta.label,
      targetUnit: meta.unit,
      value: null,
      source: "uncertain",
      originalValue: raw.value,
      originalUnit: raw.unit,
      evidence: raw.evidence,
      converted: false,
      note: raw.unit ? `Original measurement: ${raw.value} ${raw.unit}` : null,
      issue: conversion.reason,
      requiresConfirmation: true,
    };
  }

  const boundsIssue = checkBounds(key, conversion.normalizedValue);
  const source: ParameterSource = raw.status === "uncertain" ? "uncertain" : raw.status;
  const note = conversion.converted
    ? `Original measurement: ${raw.value} ${conversion.canonicalOriginalUnit}`
    : null;

  return {
    key,
    label: meta.label,
    targetUnit: meta.unit,
    value: conversion.normalizedValue,
    source,
    originalValue: raw.value,
    originalUnit: conversion.canonicalOriginalUnit,
    evidence: raw.evidence,
    converted: conversion.converted,
    note,
    issue:
      boundsIssue ??
      (source === "uncertain" ? "Please confirm this uncertain reading." : null),
    requiresConfirmation: boundsIssue !== null || source === "uncertain",
  };
}

/**
 * Converts a validated raw Gemini extraction into a scientifically normalized,
 * provenance-tracked configuration ready for human review.
 * Never fabricates required values and never silently clamps out-of-bounds values.
 */
export function normalizeDiagramRecognition(
  raw: RawDiagramRecognition
): NormalizedRecognition {
  const warnings = [...raw.warnings];
  const isSupported = isSupportedClassification(raw.classification);

  let initialVelocity = normalizeSingleMeasurement(
    "initialVelocity",
    raw.parameters.initialVelocity
  );
  let launchAngle = normalizeSingleMeasurement("launchAngle", raw.parameters.launchAngle);
  let initialHeight = normalizeSingleMeasurement("initialHeight", raw.parameters.initialHeight);
  let gravity = normalizeSingleMeasurement("gravity", raw.parameters.gravity);
  let mass = normalizeSingleMeasurement("mass", raw.parameters.mass);

  // Special scientific contextual rules for supported experiments
  if (isSupported) {
    // Free fall from rest
    if (raw.classification === "free_fall") {
      if (initialVelocity.source === "missing") {
        initialVelocity = {
          ...initialVelocity,
          value: 0,
          source: "inferred",
          note: "Inferred as 0 m/s for an object dropped from rest.",
          issue: null,
          requiresConfirmation: false,
        };
      }
      if (launchAngle.source === "missing") {
        launchAngle = {
          ...launchAngle,
          value: 0,
          source: "suggested",
          note: "Angle is not applicable for zero-speed free fall (normalized to 0°).",
          issue: null,
          requiresConfirmation: false,
        };
      }
    }

    // Horizontal launch explicit angle inference
    if (raw.classification === "horizontal_launch" && launchAngle.source === "missing") {
      launchAngle = {
        ...launchAngle,
        value: 0,
        source: "inferred",
        note: "Inferred as 0° for an explicit horizontal launch.",
        issue: null,
        requiresConfirmation: false,
      };
    }

    // Vertical upward launch explicit angle inference
    if (raw.classification === "vertical_launch" && launchAngle.source === "missing") {
      launchAngle = {
        ...launchAngle,
        value: 90,
        source: "inferred",
        note: "Inferred as 90° for a vertical upward launch.",
        issue: null,
        requiresConfirmation: false,
      };
    }

    // Gravity policy: suggest Earth default or infer matching planet preset
    if (gravity.source === "missing") {
      if (raw.environment !== "unknown") {
        const presetId: GravityPresetId = raw.environment;
        const preset = GRAVITY_PRESETS[presetId];
        gravity = {
          ...gravity,
          value: preset.gravity,
          source: "inferred",
          note: `${preset.name} gravity inferred from environment label in the diagram.`,
          issue: null,
          requiresConfirmation: false,
        };
      } else {
        gravity = {
          ...gravity,
          value: GRAVITY_PRESETS.earth.gravity,
          source: "suggested",
          note: "Earth gravity is suggested because no value was provided.",
          issue: null,
          requiresConfirmation: false,
        };
      }
    } else if (raw.environment !== "unknown" && gravity.value !== null) {
      const preset = GRAVITY_PRESETS[raw.environment];
      if (Math.abs(gravity.value - preset.gravity) > 0.25) {
        warnings.push(
          `Diagram mentions ${preset.name} (${preset.gravity} m/s²), but specifies g = ${Number(gravity.value.toFixed(2))} m/s². Please confirm which value to use.`
        );
        gravity = {
          ...gravity,
          source: "uncertain",
          issue: `Conflicts with ${preset.name} reference gravity (${preset.gravity} m/s²).`,
          requiresConfirmation: true,
        };
      }
    }

    // Mass policy: suggest 1 kg when unspecified (explain why)
    if (mass.source === "missing") {
      mass = {
        ...mass,
        value: DEFAULT_PROJECTILE_PARAMETERS.mass,
        source: "suggested",
        note: "1 kg is suggested. Mass does not affect ideal trajectory shape, only energy.",
        issue: null,
        requiresConfirmation: false,
      };
    }

    // Level-ground projectile with missing height gets explicit suggestion only for level launch
    if (raw.classification === "projectile" && initialHeight.source === "missing") {
      initialHeight = {
        ...initialHeight,
        value: 0,
        source: "suggested",
        note: "0 m is suggested assuming launch and landing are on the same ground plane.",
        issue: null,
        requiresConfirmation: false,
      };
    }
  }

  const environment: EnvironmentId =
    raw.environment !== "unknown" &&
    gravity.value !== null &&
    Math.abs(gravity.value - GRAVITY_PRESETS[raw.environment].gravity) <= 0.05
      ? raw.environment
      : resolveEnvironmentFromGravity(gravity.value);

  return {
    classification: raw.classification,
    isSupported,
    experimentTitle: getExperimentTitle(raw.classification),
    environment,
    recognizedEnvironment: raw.environment,
    parameters: {
      initialVelocity,
      launchAngle,
      initialHeight,
      gravity,
      mass,
    },
    warnings,
    summary: raw.summary,
  };
}
