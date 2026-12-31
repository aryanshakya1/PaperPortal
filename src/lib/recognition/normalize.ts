import {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  PROJECTILE_BOUNDS,
  type GravityPresetId,
} from "@/lib/physics";
import {
  DEFAULT_PENDULUM_PARAMETERS,
  PENDULUM_BOUNDS,
} from "@/lib/physics/pendulum";
import {
  DEFAULT_SPRING_PARAMETERS,
  SPRING_BOUNDS,
} from "@/lib/physics/spring";
import type { EnvironmentId } from "@/lib/lab/projectile-lab";
import {
  getExperimentTitle,
  isSupportedClassification,
  type NormalizedParameter,
  type NormalizedPendulumParameter,
  type NormalizedRecognition,
  type NormalizedSpringParameter,
  type ParameterKey,
  type ParameterSource,
  type PendulumParameterKey,
  type RawDiagramRecognition,
  type RecognizedMeasurement,
  type SpringParameterKey,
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

function normalizePendulumParameters(
  raw: RawDiagramRecognition,
  warnings: string[]
): Readonly<Record<PendulumParameterKey, NormalizedPendulumParameter>> {
  const missingMeas: RecognizedMeasurement = {
    value: null,
    unit: null,
    status: "missing",
    evidence: null,
  };

  const makePendulumField = (
    key: PendulumParameterKey,
    label: string,
    targetUnit: string,
    meas: RecognizedMeasurement,
    unitKey: ParameterKey,
    defaultValue: number,
    defaultNote: string
  ): NormalizedPendulumParameter => {
    if (meas.value === null || meas.status === "missing") {
      return {
        key,
        label,
        targetUnit,
        value: defaultValue,
        source: "suggested",
        originalValue: null,
        originalUnit: null,
        evidence: null,
        converted: false,
        note: defaultNote,
        issue: null,
        requiresConfirmation: false,
      };
    }

    const conversion = normalizeMeasurementUnit(unitKey, meas.value, meas.unit);
    if (!conversion.success) {
      return {
        key,
        label,
        targetUnit,
        value: null,
        source: "uncertain",
        originalValue: meas.value,
        originalUnit: meas.unit,
        evidence: meas.evidence,
        converted: false,
        note: meas.unit ? `Original measurement: ${meas.value} ${meas.unit}` : null,
        issue: conversion.reason,
        requiresConfirmation: true,
      };
    }

    const bounds = PENDULUM_BOUNDS[key];
    const boundsIssue =
      !Number.isFinite(conversion.normalizedValue) ||
      conversion.normalizedValue < bounds.min ||
      conversion.normalizedValue > bounds.max
        ? `Out of supported range (${bounds.min}–${bounds.max} ${bounds.unit}).`
        : null;

    const source: ParameterSource = meas.status === "uncertain" ? "uncertain" : meas.status;
    return {
      key,
      label,
      targetUnit,
      value: conversion.normalizedValue,
      source,
      originalValue: meas.value,
      originalUnit: conversion.canonicalOriginalUnit,
      evidence: meas.evidence,
      converted: conversion.converted,
      note: conversion.converted
        ? `Original measurement: ${meas.value} ${conversion.canonicalOriginalUnit}`
        : null,
      issue:
        boundsIssue ??
        (source === "uncertain" ? "Please confirm this uncertain reading." : null),
      requiresConfirmation: boundsIssue !== null || source === "uncertain",
    };
  };

  const length = makePendulumField(
    "length",
    "String length",
    "m",
    raw.parameters.length ?? missingMeas,
    "initialHeight",
    DEFAULT_PENDULUM_PARAMETERS.length,
    "1 m is suggested because no string length was labeled."
  );

  const releaseAngle = makePendulumField(
    "releaseAngle",
    "Release angle",
    "°",
    raw.parameters.launchAngle,
    "launchAngle",
    DEFAULT_PENDULUM_PARAMETERS.releaseAngle,
    "30° is suggested because no release angle was labeled."
  );

  const mass = makePendulumField(
    "mass",
    "Bob mass",
    "kg",
    raw.parameters.mass,
    "mass",
    DEFAULT_PENDULUM_PARAMETERS.mass,
    "1 kg is suggested. Mass does not affect ideal pendulum period, only energy and tension."
  );

  let gravity = makePendulumField(
    "gravity",
    "Gravity",
    "m/s²",
    raw.parameters.gravity,
    "gravity",
    DEFAULT_PENDULUM_PARAMETERS.gravity,
    "Earth gravity (9.81 m/s²) is suggested because no value was provided."
  );

  if (
    raw.environment !== "unknown" &&
    (raw.parameters.gravity.value === null || raw.parameters.gravity.status === "missing")
  ) {
    const preset = GRAVITY_PRESETS[raw.environment];
    gravity = {
      ...gravity,
      value: preset.gravity,
      source: "inferred",
      note: `${preset.name} gravity inferred from environment label in the diagram.`,
    };
  } else if (raw.environment !== "unknown" && gravity.value !== null) {
    const preset = GRAVITY_PRESETS[raw.environment];
    if (Math.abs(gravity.value - preset.gravity) > 0.25) {
      warnings.push(
        `Diagram mentions ${preset.name} (${preset.gravity} m/s²), but specifies g = ${Number(gravity.value.toFixed(2))} m/s². Please confirm which value to use.`
      );
    }
  }

  return { length, releaseAngle, mass, gravity };
}

function normalizeSpringConstant(value: number, unit: string | null): { ok: true; value: number; unit: string; converted: boolean } | { ok: false; reason: string } {
  if (!unit) return { ok: false, reason: "Unit is missing. Use N/m, N/cm, or kN/m." };
  const u = unit.trim().toLowerCase().replace(/\s+/g, "");
  if (u === "n/m" || u === "nm-1" || u === "nm^-1") return { ok: true, value, unit: "N/m", converted: false };
  if (u === "n/cm") return { ok: true, value: value * 100, unit: "N/cm", converted: true };
  if (u === "kn/m") return { ok: true, value: value * 1000, unit: "kN/m", converted: true };
  return { ok: false, reason: `Unsupported stiffness unit "${unit}". Use N/m, N/cm, or kN/m.` };
}

function normalizeDampingCoeff(value: number, unit: string | null): { ok: true; value: number; unit: string; converted: boolean } | { ok: false; reason: string } {
  if (!unit) return { ok: false, reason: "Unit is missing. Use N·s/m or kg/s." };
  const u = unit.trim().toLowerCase().replaceAll("·", "").replaceAll("*", "").replaceAll(".", "").replace(/\s+/g, "");
  if (u === "ns/m" || u === "kg/s" || u === "kgs-1") return { ok: true, value, unit: unit.trim(), converted: false };
  return { ok: false, reason: `Unsupported damping unit "${unit}". Use N·s/m or kg/s.` };
}

function normalizeSpringParameters(
  raw: RawDiagramRecognition
): Readonly<Record<SpringParameterKey, NormalizedSpringParameter>> {
  const missingMeas: RecognizedMeasurement = { value: null, unit: null, status: "missing", evidence: null };

  const makeBasic = (
    key: "mass" | "initialDisplacement" | "initialVelocity",
    label: string,
    targetUnit: string,
    meas: RecognizedMeasurement,
    unitKey: ParameterKey,
    defaultVal: number,
    defaultNote: string
  ): NormalizedSpringParameter => {
    if (meas.value === null || meas.status === "missing") {
      return {
        key,
        label,
        targetUnit,
        value: defaultVal,
        source: "suggested",
        originalValue: null,
        originalUnit: null,
        evidence: null,
        converted: false,
        note: defaultNote,
        issue: null,
        requiresConfirmation: false,
      };
    }
    const conv = normalizeMeasurementUnit(unitKey, meas.value, meas.unit);
    if (!conv.success) {
      return {
        key,
        label,
        targetUnit,
        value: null,
        source: "uncertain",
        originalValue: meas.value,
        originalUnit: meas.unit,
        evidence: meas.evidence,
        converted: false,
        note: meas.unit ? `Original measurement: ${meas.value} ${meas.unit}` : null,
        issue: conv.reason,
        requiresConfirmation: true,
      };
    }
    const bounds = SPRING_BOUNDS[key];
    const boundsIssue =
      !Number.isFinite(conv.normalizedValue) ||
      conv.normalizedValue < bounds.min ||
      conv.normalizedValue > bounds.max
        ? `Out of supported range (${bounds.min}–${bounds.max} ${bounds.unit}).`
        : null;
    const source: ParameterSource = meas.status === "uncertain" ? "uncertain" : meas.status;
    return {
      key,
      label,
      targetUnit,
      value: conv.normalizedValue,
      source,
      originalValue: meas.value,
      originalUnit: conv.canonicalOriginalUnit,
      evidence: meas.evidence,
      converted: conv.converted,
      note: conv.converted ? `Original measurement: ${meas.value} ${conv.canonicalOriginalUnit}` : null,
      issue: boundsIssue ?? (source === "uncertain" ? "Please confirm this uncertain reading." : null),
      requiresConfirmation: boundsIssue !== null || source === "uncertain",
    };
  };

  const mass = makeBasic("mass", "Mass", "kg", raw.parameters.mass, "mass", DEFAULT_SPRING_PARAMETERS.mass, "1 kg is suggested because no mass was labeled.");
  const initialDisplacement = makeBasic(
    "initialDisplacement",
    "Initial displacement",
    "m",
    raw.parameters.initialDisplacement ?? missingMeas,
    "initialHeight",
    DEFAULT_SPRING_PARAMETERS.initialDisplacement,
    "0.20 m is suggested because no initial displacement was labeled."
  );
  const initialVelocity = makeBasic(
    "initialVelocity",
    "Initial velocity",
    "m/s",
    raw.parameters.initialVelocity,
    "initialVelocity",
    DEFAULT_SPRING_PARAMETERS.initialVelocity,
    "0 m/s is suggested assuming release from rest."
  );

  // Spring constant k
  const rawK = raw.parameters.springConstant ?? missingMeas;
  let springConstant: NormalizedSpringParameter;
  if (rawK.value === null || rawK.status === "missing") {
    springConstant = {
      key: "springConstant",
      label: "Spring constant",
      targetUnit: "N/m",
      value: DEFAULT_SPRING_PARAMETERS.springConstant,
      source: "suggested",
      originalValue: null,
      originalUnit: null,
      evidence: null,
      converted: false,
      note: "20 N/m is suggested because no spring constant was labeled.",
      issue: null,
      requiresConfirmation: false,
    };
  } else {
    const kConv = normalizeSpringConstant(rawK.value, rawK.unit);
    if (!kConv.ok) {
      springConstant = {
        key: "springConstant",
        label: "Spring constant",
        targetUnit: "N/m",
        value: null,
        source: "uncertain",
        originalValue: rawK.value,
        originalUnit: rawK.unit,
        evidence: rawK.evidence,
        converted: false,
        note: null,
        issue: kConv.reason,
        requiresConfirmation: true,
      };
    } else {
      const b = SPRING_BOUNDS.springConstant;
      const bi =
        !Number.isFinite(kConv.value) || kConv.value < b.min || kConv.value > b.max
          ? `Out of supported range (${b.min}–${b.max} ${b.unit}).`
          : null;
      springConstant = {
        key: "springConstant",
        label: "Spring constant",
        targetUnit: "N/m",
        value: kConv.value,
        source: rawK.status === "uncertain" ? "uncertain" : rawK.status,
        originalValue: rawK.value,
        originalUnit: kConv.unit,
        evidence: rawK.evidence,
        converted: kConv.converted,
        note: kConv.converted ? `Original measurement: ${rawK.value} ${kConv.unit}` : null,
        issue: bi,
        requiresConfirmation: bi !== null || rawK.status === "uncertain",
      };
    }
  }

  // Damping coefficient c
  const rawC = raw.parameters.dampingCoefficient ?? missingMeas;
  let dampingCoefficient: NormalizedSpringParameter;
  if (rawC.value === null || rawC.status === "missing") {
    dampingCoefficient = {
      key: "dampingCoefficient",
      label: "Damping coefficient",
      targetUnit: "N·s/m",
      value: DEFAULT_SPRING_PARAMETERS.dampingCoefficient,
      source: "suggested",
      originalValue: null,
      originalUnit: null,
      evidence: null,
      converted: false,
      note: "0 N·s/m (undamped) is suggested because no damping was labeled.",
      issue: null,
      requiresConfirmation: false,
    };
  } else {
    const cConv = normalizeDampingCoeff(rawC.value, rawC.unit);
    if (!cConv.ok) {
      dampingCoefficient = {
        key: "dampingCoefficient",
        label: "Damping coefficient",
        targetUnit: "N·s/m",
        value: null,
        source: "uncertain",
        originalValue: rawC.value,
        originalUnit: rawC.unit,
        evidence: rawC.evidence,
        converted: false,
        note: null,
        issue: cConv.reason,
        requiresConfirmation: true,
      };
    } else {
      const b = SPRING_BOUNDS.dampingCoefficient;
      const bi =
        !Number.isFinite(cConv.value) || cConv.value < b.min || cConv.value > b.max
          ? `Out of supported range (${b.min}–${b.max} ${b.unit}).`
          : null;
      dampingCoefficient = {
        key: "dampingCoefficient",
        label: "Damping coefficient",
        targetUnit: "N·s/m",
        value: cConv.value,
        source: rawC.status === "uncertain" ? "uncertain" : rawC.status,
        originalValue: rawC.value,
        originalUnit: cConv.unit,
        evidence: rawC.evidence,
        converted: cConv.converted,
        note: null,
        issue: bi,
        requiresConfirmation: bi !== null || rawC.status === "uncertain",
      };
    }
  }

  return { mass, springConstant, initialDisplacement, initialVelocity, dampingCoefficient };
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

  if (raw.classification === "spring_mass") {
    const springParameters = normalizeSpringParameters(raw);
    return {
      classification: raw.classification,
      isSupported: true,
      experimentTitle: getExperimentTitle(raw.classification),
      environment: "earth",
      recognizedEnvironment: raw.environment,
      parameters: {
        initialVelocity: normalizeSingleMeasurement("initialVelocity", raw.parameters.initialVelocity),
        launchAngle: normalizeSingleMeasurement("launchAngle", raw.parameters.launchAngle),
        initialHeight: normalizeSingleMeasurement("initialHeight", raw.parameters.initialHeight),
        gravity: normalizeSingleMeasurement("gravity", raw.parameters.gravity),
        mass: normalizeSingleMeasurement("mass", raw.parameters.mass),
      },
      springParameters,
      warnings,
      summary: raw.summary,
    };
  }

  if (raw.classification === "simple_pendulum") {
    const pendulumParameters = normalizePendulumParameters(raw, warnings);
    const environment: EnvironmentId =
      raw.environment !== "unknown" &&
      pendulumParameters.gravity.value !== null &&
      Math.abs(pendulumParameters.gravity.value - GRAVITY_PRESETS[raw.environment].gravity) <= 0.05
        ? raw.environment
        : resolveEnvironmentFromGravity(pendulumParameters.gravity.value);

    return {
      classification: raw.classification,
      isSupported: true,
      experimentTitle: getExperimentTitle(raw.classification),
      environment,
      recognizedEnvironment: raw.environment,
      parameters: {
        initialVelocity: normalizeSingleMeasurement("initialVelocity", raw.parameters.initialVelocity),
        launchAngle: normalizeSingleMeasurement("launchAngle", raw.parameters.launchAngle),
        initialHeight: normalizeSingleMeasurement("initialHeight", raw.parameters.initialHeight),
        gravity: normalizeSingleMeasurement("gravity", raw.parameters.gravity),
        mass: normalizeSingleMeasurement("mass", raw.parameters.mass),
      },
      pendulumParameters,
      warnings,
      summary: raw.summary,
    };
  }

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
