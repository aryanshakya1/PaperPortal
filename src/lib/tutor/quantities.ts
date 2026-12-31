import type {
  ServerTutorPhysicsContext,
  TutorContextSnapshot,
  ValidatedExperimentAction,
} from "./types";
import { reconstructServerPhysicsContext } from "./context";

export type QuantityDimension =
  | "length"
  | "time"
  | "speed"
  | "acceleration"
  | "angle"
  | "angular_velocity"
  | "angular_acceleration"
  | "mass"
  | "force"
  | "energy"
  | "power"
  | "frequency"
  | "stiffness"
  | "damping"
  | "dimensionless"
  | "percent";

export interface ScientificQuantity {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly unit: string;
  readonly dimension: QuantityDimension;
  readonly precision: number;
  readonly formatted: string;
}

export interface QuantityReference {
  readonly source: "current" | "proposed";
  readonly quantity: string;
}

export interface ResolvedQuantityRef extends ScientificQuantity {
  readonly source: "current" | "proposed";
}

export interface UnitContradiction {
  readonly quantityLabel: string;
  readonly expectedUnit: string;
  readonly matchedSnippet: string;
  readonly detectedUnit: string;
}

function formatQtyValue(value: number, precision: number, unit: string): string {
  const safe = Number.isFinite(value) ? value : 0;
  const rounded = Number(safe.toFixed(precision));
  const clean = Object.is(rounded, -0) ? 0 : rounded;
  const numStr = clean.toFixed(precision);
  if (!unit) return numStr;
  if (unit === "°" || unit === "%") return `${numStr}${unit}`;
  return `${numStr} ${unit}`;
}

function makeQty(
  id: string,
  label: string,
  value: number | null | undefined,
  unit: string,
  dimension: QuantityDimension,
  precision: number
): ScientificQuantity | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null;
  }
  return {
    id,
    label,
    value,
    unit,
    dimension,
    precision,
    formatted: formatQtyValue(value, precision, unit),
  };
}

/**
 * Builds the authoritative allowlisted scientific quantity registry from
 * a server-reconstructed deterministic physics context.
 */
export function buildQuantityRegistryFromServerContext(
  ctx: ServerTutorPhysicsContext
): Readonly<Record<string, ScientificQuantity>> {
  const entries: (ScientificQuantity | null)[] = [];

  if (ctx.lab === "projectile") {
    entries.push(
      makeQty("initialVelocity", "Initial speed", ctx.parameters.initialVelocity, "m/s", "speed", 2),
      makeQty("launchAngle", "Launch angle", ctx.parameters.launchAngle, "°", "angle", 1),
      makeQty("initialHeight", "Initial height", ctx.parameters.initialHeight, "m", "length", 2),
      makeQty("mass", "Mass", ctx.parameters.mass, "kg", "mass", 2),
      makeQty("gravity", "Gravity", ctx.parameters.gravity, "m/s²", "acceleration", 2),
      makeQty("range", "Horizontal range", ctx.predictions.horizontalRange, "m", "length", 2),
      makeQty("maxHeight", "Maximum height", ctx.predictions.maximumHeight, "m", "length", 2),
      makeQty("timeOfFlight", "Flight time", ctx.predictions.timeOfFlight, "s", "time", 2),
      makeQty("timeToApex", "Time to apex", ctx.predictions.timeToApex, "s", "time", 2),
      makeQty("initialVelocityX", "Initial horizontal velocity", ctx.predictions.initialVelocityX, "m/s", "speed", 2),
      makeQty("initialVelocityY", "Initial vertical velocity", ctx.predictions.initialVelocityY, "m/s", "speed", 2),
      makeQty("impactSpeed", "Impact speed", ctx.predictions.impactSpeed, "m/s", "speed", 2),
      makeQty("x", "Horizontal position", ctx.currentState.x, "m", "length", 2),
      makeQty("y", "Vertical position", ctx.currentState.y, "m", "length", 2),
      makeQty("vx", "Horizontal velocity", ctx.currentState.vx, "m/s", "speed", 2),
      makeQty("vy", "Vertical velocity", ctx.currentState.vy, "m/s", "speed", 2),
      makeQty("speed", "Speed", ctx.currentState.speed, "m/s", "speed", 2),
      makeQty("kineticEnergy", "Kinetic energy", ctx.currentState.kineticEnergy, "J", "energy", 2),
      makeQty("potentialEnergy", "Potential energy", ctx.currentState.potentialEnergy, "J", "energy", 2),
      makeQty("totalEnergy", "Total mechanical energy", ctx.currentState.totalEnergy, "J", "energy", 2)
    );
  } else if (ctx.lab === "pendulum") {
    entries.push(
      makeQty("length", "String length", ctx.parameters.length, "m", "length", 2),
      makeQty("releaseAngle", "Release angle", ctx.parameters.releaseAngle, "°", "angle", 1),
      makeQty("mass", "Bob mass", ctx.parameters.mass, "kg", "mass", 2),
      makeQty("gravity", "Gravity", ctx.parameters.gravity, "m/s²", "acceleration", 2),
      makeQty("angleDeg", "Current angle", ctx.currentState.angleDeg, "°", "angle", 1),
      makeQty("angularVelocity", "Angular velocity", ctx.currentState.angularVelocity, "rad/s", "angular_velocity", 3),
      makeQty("angularAcceleration", "Angular acceleration", ctx.currentState.angularAcceleration, "rad/s²", "angular_acceleration", 3),
      makeQty("speed", "Tangential speed", ctx.currentState.speed, "m/s", "speed", 3),
      makeQty("height", "Height above lowest", ctx.currentState.heightAboveLowest, "m", "length", 3),
      makeQty("tension", "String tension", ctx.currentState.tension, "N", "force", 2),
      makeQty("kineticEnergy", "Kinetic energy", ctx.currentState.kineticEnergy, "J", "energy", 3),
      makeQty("potentialEnergy", "Potential energy", ctx.currentState.potentialEnergy, "J", "energy", 3),
      makeQty("totalEnergy", "Total energy", ctx.currentState.totalEnergy, "J", "energy", 3),
      makeQty("nonlinearPeriod", "Nonlinear period", ctx.predictions.nonlinearPeriod, "s", "time", 3),
      makeQty("smallAnglePeriod", "Small-angle period", ctx.predictions.smallAnglePeriod, "s", "time", 3),
      makeQty("frequency", "Frequency", ctx.predictions.frequency, "Hz", "frequency", 3),
      makeQty("approximationErrorPercent", "Small-angle error", ctx.predictions.approximationErrorPercent, "%", "percent", 2),
      makeQty("maxSpeed", "Maximum speed", ctx.predictions.maxSpeed, "m/s", "speed", 3),
      makeQty("maxTension", "Maximum tension", ctx.predictions.maxTension, "N", "force", 2)
    );
  } else {
    entries.push(
      makeQty("mass", "Mass", ctx.parameters.mass, "kg", "mass", 2),
      makeQty("springConstant", "Spring stiffness", ctx.parameters.springConstant, "N/m", "stiffness", 2),
      makeQty("initialDisplacement", "Initial displacement", ctx.parameters.initialDisplacement, "m", "length", 3),
      makeQty("initialVelocity", "Initial velocity", ctx.parameters.initialVelocity, "m/s", "speed", 2),
      makeQty("dampingCoefficient", "Damping coefficient", ctx.parameters.dampingCoefficient, "N·s/m", "damping", 2),
      makeQty("criticalDamping", "Critical damping", ctx.predictions.criticalDamping, "N·s/m", "damping", 3),
      makeQty("dampingRatio", "Damping ratio", ctx.predictions.dampingRatio, "", "dimensionless", 3),
      makeQty("naturalOmega", "Natural angular frequency", ctx.predictions.naturalOmega, "rad/s", "angular_velocity", 3),
      makeQty("naturalFrequency", "Natural frequency", ctx.predictions.naturalFrequency, "Hz", "frequency", 3),
      makeQty("naturalPeriod", "Natural period", ctx.predictions.naturalPeriod, "s", "time", 3),
      makeQty("dampedPeriod", "Damped period", ctx.predictions.dampedPeriod, "s", "time", 3),
      makeQty("displacement", "Displacement", ctx.currentState.displacement, "m", "length", 3),
      makeQty("velocity", "Velocity", ctx.currentState.velocity, "m/s", "speed", 3),
      makeQty("acceleration", "Acceleration", ctx.currentState.acceleration, "m/s²", "acceleration", 3),
      makeQty("springForce", "Spring force", ctx.currentState.springForce, "N", "force", 3),
      makeQty("dampingForce", "Damping force", ctx.currentState.dampingForce, "N", "force", 3),
      makeQty("netForce", "Net force", ctx.currentState.netForce, "N", "force", 3),
      makeQty("kineticEnergy", "Kinetic energy", ctx.currentState.kineticEnergy, "J", "energy", 3),
      makeQty("potentialEnergy", "Elastic potential energy", ctx.currentState.potentialEnergy, "J", "energy", 3),
      makeQty("mechanicalEnergy", "Mechanical energy", ctx.currentState.mechanicalEnergy, "J", "energy", 3),
      makeQty("dissipatedEnergy", "Dissipated energy", ctx.currentState.dissipatedEnergy, "J", "energy", 3),
      makeQty("dissipatedPower", "Dissipation power", ctx.currentState.dissipatedPower, "W", "power", 3),
      makeQty("initialEnergy", "Initial energy", ctx.predictions.initialEnergy, "J", "energy", 3)
    );
  }

  const registry: Record<string, ScientificQuantity> = {};
  for (const item of entries) {
    if (item) registry[item.id] = item;
  }
  return registry;
}

/**
 * Resolves allowlisted AI `quantityReferences` against deterministic server-side
 * physics registries. Invalid IDs or missing proposed experiments are dropped safely.
 */
export function resolveQuantityReferences(
  refs: readonly QuantityReference[] | undefined,
  currentSnapshot: TutorContextSnapshot,
  experiment: ValidatedExperimentAction | null
): readonly ResolvedQuantityRef[] {
  if (!refs || refs.length === 0) return [];

  const currentCtx = reconstructServerPhysicsContext(currentSnapshot);
  const currentRegistry = buildQuantityRegistryFromServerContext(currentCtx);

  let proposedRegistry: Readonly<Record<string, ScientificQuantity>> | null = null;
  if (experiment) {
    if (experiment.patch.lab === "projectile" && currentSnapshot.lab === "projectile") {
      proposedRegistry = buildQuantityRegistryFromServerContext(
        reconstructServerPhysicsContext({
          ...currentSnapshot,
          environment: experiment.patch.nextEnvironment ?? currentSnapshot.environment,
          parameters: experiment.patch.nextParameters,
          elapsedTime: 0,
          playbackStatus: "ready",
        })
      );
    } else if (experiment.patch.lab === "pendulum" && currentSnapshot.lab === "pendulum") {
      proposedRegistry = buildQuantityRegistryFromServerContext(
        reconstructServerPhysicsContext({
          ...currentSnapshot,
          environment: experiment.patch.nextEnvironment ?? currentSnapshot.environment,
          parameters: {
            length: experiment.patch.nextParameters.length,
            releaseAngle: experiment.patch.nextParameters.releaseAngle,
            mass: experiment.patch.nextParameters.mass,
            gravity: experiment.patch.nextParameters.gravity,
            initialAngularVelocity: experiment.patch.nextParameters.initialAngularVelocity ?? 0,
          },
          elapsedTime: 0,
          playbackStatus: "ready",
        })
      );
    } else if (experiment.patch.lab === "spring" && currentSnapshot.lab === "spring") {
      proposedRegistry = buildQuantityRegistryFromServerContext(
        reconstructServerPhysicsContext({
          ...currentSnapshot,
          parameters: experiment.patch.nextParameters,
          elapsedTime: 0,
          playbackStatus: "ready",
        })
      );
    }
  }

  const resolved: ResolvedQuantityRef[] = [];
  const seen = new Set<string>();
  for (const ref of refs) {
    const key = `${ref.source}:${ref.quantity}`;
    if (seen.has(key)) continue;
    const registry = ref.source === "proposed" ? proposedRegistry : currentRegistry;
    if (!registry) continue;
    const qty = registry[ref.quantity];
    if (!qty) continue;
    seen.add(key);
    resolved.push({ ...qty, source: ref.source });
  }
  return resolved;
}

interface DimensionRule {
  readonly label: string;
  readonly expectedUnit: string;
  readonly termPattern: RegExp;
  readonly forbiddenUnits: RegExp;
}

const CONTRADICTION_RULES: readonly DimensionRule[] = [
  {
    label: "Range",
    expectedUnit: "m",
    termPattern: /\b(?:horizontal\s+)?range\b[^.\n;]{0,36}?(-?\d+(?:\.\d+)?)\s*(seconds?|sec|s|kg|kilograms?|joules?|newtons?|hz|hertz|watts?|m\/s²|m\/s\^2|m\/s)\b/gi,
    forbiddenUnits: /^(seconds?|sec|s|kg|kilograms?|joules?|newtons?|hz|hertz|watts?|m\/s²|m\/s\^2|m\/s)$/i,
  },
  {
    label: "Period",
    expectedUnit: "s",
    termPattern: /\b(?:natural\s+|nonlinear\s+|damped\s+|small-angle\s+)?period\b[^.\n;]{0,36}?(-?\d+(?:\.\d+)?)\s*(metres?|meters?|m|kg|kilograms?|joules?|newtons?|hz|hertz|watts?|m\/s)\b/gi,
    forbiddenUnits: /^(metres?|meters?|m|kg|kilograms?|joules?|newtons?|hz|hertz|watts?|m\/s)$/i,
  },
  {
    label: "Velocity",
    expectedUnit: "m/s",
    termPattern: /\b(?:initial\s+|horizontal\s+|vertical\s+)?velocity\b[^.\n;]{0,36}?(-?\d+(?:\.\d+)?)\s*(kg|kilograms?|seconds?|sec|joules?|newtons?|watts?|hz|hertz)\b/gi,
    forbiddenUnits: /^(kg|kilograms?|seconds?|sec|joules?|newtons?|watts?|hz|hertz)$/i,
  },
  {
    label: "Force",
    expectedUnit: "N",
    termPattern: /\b(?:spring\s+|damping\s+|net\s+|restoring\s+)?force\b[^.\n;]{0,36}?(-?\d+(?:\.\d+)?)\s*(joules?|j|watts?|w|seconds?|sec|kg|kilograms?|metres?|meters?|m\/s)\b/gi,
    forbiddenUnits: /^(joules?|j|watts?|w|seconds?|sec|kg|kilograms?|metres?|meters?|m\/s)$/i,
  },
  {
    label: "Energy",
    expectedUnit: "J",
    termPattern: /\b(?:kinetic\s+|potential\s+|mechanical\s+|total\s+|dissipated\s+|initial\s+)?energy\b[^.\n;]{0,36}?(-?\d+(?:\.\d+)?)\s*(newtons?|n|watts?|w|seconds?|sec|kg|kilograms?|metres?|meters?|m\/s)\b/gi,
    forbiddenUnits: /^(newtons?|n|watts?|w|seconds?|sec|kg|kilograms?|metres?|meters?|m\/s)$/i,
  },
  {
    label: "Gravity",
    expectedUnit: "m/s²",
    termPattern: /\bgravity\b[^.\n;]{0,30}?(-?\d+(?:\.\d+)?)\s*(m\/s(?!²|\^2)|seconds?|sec|kg|joules?|newtons?)\b/gi,
    forbiddenUnits: /^(m\/s|seconds?|sec|kg|joules?|newtons?)$/i,
  },
  {
    label: "Damping ratio",
    expectedUnit: "dimensionless",
    termPattern: /\bdamping\s+ratio\b[^.\n;]{0,30}?(-?\d+(?:\.\d+)?)\s*(n·s\/m|n\*s\/m|ns\/m|newtons?|joules?|seconds?|metres?|meters?|kg)\b/gi,
    forbiddenUnits: /^(n·s\/m|n\*s\/m|ns\/m|newtons?|joules?|seconds?|metres?|meters?|kg)$/i,
  },
  {
    label: "Power",
    expectedUnit: "W",
    termPattern: /\b(?:dissipation\s+|dissipated\s+)?power\b[^.\n;]{0,30}?(-?\d+(?:\.\d+)?)\s*(joules?|j|newtons?|seconds?|sec|kg|metres?|meters?)\b/gi,
    forbiddenUnits: /^(joules?|j|newtons?|seconds?|sec|kg|metres?|meters?)$/i,
  },
  {
    label: "Frequency",
    expectedUnit: "Hz",
    termPattern: /\b(?:natural\s+|damped\s+)?frequency\b[^.\n;]{0,30}?(-?\d+(?:\.\d+)?)\s*(seconds?|sec|metres?|meters?|kg|joules?|newtons?)\b/gi,
    forbiddenUnits: /^(seconds?|sec|metres?|meters?|kg|joules?|newtons?)$/i,
  },
];

/**
 * Checks AI-generated prose for explicit physical-dimension contradictions
 * (e.g., "range is 163.1 seconds", "period is 1.405 metres").
 * Never performs blind global number replacement.
 */
export function detectUnitContradictions(text: string): readonly UnitContradiction[] {
  const found: UnitContradiction[] = [];
  for (const rule of CONTRADICTION_RULES) {
    rule.termPattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = rule.termPattern.exec(text)) !== null) {
      const unit = match[2] ?? "";
      if (rule.forbiddenUnits.test(unit)) {
        found.push({
          quantityLabel: rule.label,
          expectedUnit: rule.expectedUnit,
          matchedSnippet: match[0].trim(),
          detectedUnit: unit,
        });
      }
    }
  }
  return found;
}
