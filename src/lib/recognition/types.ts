import type { EnvironmentId } from "@/lib/lab/projectile-lab";
import type { ProjectileParameters } from "@/lib/physics";
import type { PendulumParameters } from "@/lib/physics/pendulum";
import type { SpringParameters } from "@/lib/physics/spring";

export type RecognitionStatus = "detected" | "inferred" | "missing" | "uncertain";

export type ParameterSource =
  | "detected"
  | "inferred"
  | "suggested"
  | "uncertain"
  | "missing"
  | "edited";

export type ExperimentClassification =
  | "projectile"
  | "elevated_projectile"
  | "horizontal_launch"
  | "vertical_launch"
  | "free_fall"
  | "simple_pendulum"
  | "spring_mass"
  | "unsupported"
  | "unrelated"
  | "ambiguous";

export type SupportedClassification =
  | "projectile"
  | "elevated_projectile"
  | "horizontal_launch"
  | "vertical_launch"
  | "free_fall"
  | "simple_pendulum"
  | "spring_mass";

export type PendulumParameterKey = Exclude<keyof PendulumParameters, "initialAngularVelocity">;
export type SpringParameterKey = keyof SpringParameters;

export type RecognizedEnvironment = "earth" | "moon" | "mars" | "jupiter" | "unknown";

export interface RecognizedMeasurement {
  readonly value: number | null;
  readonly unit: string | null;
  readonly status: RecognitionStatus;
  readonly evidence: string | null;
}

export interface RawDiagramRecognition {
  readonly classification: ExperimentClassification;
  readonly parameters: {
    readonly initialVelocity: RecognizedMeasurement;
    readonly launchAngle: RecognizedMeasurement;
    readonly initialHeight: RecognizedMeasurement;
    readonly gravity: RecognizedMeasurement;
    readonly mass: RecognizedMeasurement;
    readonly length?: RecognizedMeasurement;
    readonly springConstant?: RecognizedMeasurement;
    readonly initialDisplacement?: RecognizedMeasurement;
    readonly dampingCoefficient?: RecognizedMeasurement;
  };
  readonly environment: RecognizedEnvironment;
  readonly warnings: readonly string[];
  readonly summary: string;
}

export type ParameterKey = keyof ProjectileParameters;

export interface NormalizedParameter {
  readonly key: ParameterKey;
  readonly label: string;
  readonly targetUnit: string;
  /** Normalized SI value (or degrees for launchAngle). Null when missing or unconvertible. */
  readonly value: number | null;
  readonly source: ParameterSource;
  /** Original raw measurement as written in the diagram, if any. */
  readonly originalValue: number | null;
  readonly originalUnit: string | null;
  readonly evidence: string | null;
  /** True when value was converted from a non-SI unit (e.g., km/h -> m/s). */
  readonly converted: boolean;
  /** Short note explaining conversions, defaults, or conflicts. */
  readonly note: string | null;
  /** Validation or uncertainty issue blocking direct launch until resolved. */
  readonly issue: string | null;
  /** True when the user must explicitly confirm or edit this field before launching. */
  readonly requiresConfirmation: boolean;
}

export interface NormalizedPendulumParameter {
  readonly key: PendulumParameterKey;
  readonly label: string;
  readonly targetUnit: string;
  readonly value: number | null;
  readonly source: ParameterSource;
  readonly originalValue: number | null;
  readonly originalUnit: string | null;
  readonly evidence: string | null;
  readonly converted: boolean;
  readonly note: string | null;
  readonly issue: string | null;
  readonly requiresConfirmation: boolean;
}

export interface NormalizedSpringParameter {
  readonly key: SpringParameterKey;
  readonly label: string;
  readonly targetUnit: string;
  readonly value: number | null;
  readonly source: ParameterSource;
  readonly originalValue: number | null;
  readonly originalUnit: string | null;
  readonly evidence: string | null;
  readonly converted: boolean;
  readonly note: string | null;
  readonly issue: string | null;
  readonly requiresConfirmation: boolean;
}

export interface NormalizedRecognition {
  readonly classification: ExperimentClassification;
  readonly isSupported: boolean;
  readonly experimentTitle: string;
  readonly environment: EnvironmentId;
  readonly recognizedEnvironment: RecognizedEnvironment;
  readonly parameters: Readonly<Record<ParameterKey, NormalizedParameter>>;
  readonly pendulumParameters?: Readonly<Record<PendulumParameterKey, NormalizedPendulumParameter>>;
  readonly springParameters?: Readonly<Record<SpringParameterKey, NormalizedSpringParameter>>;
  readonly warnings: readonly string[];
  readonly summary: string;
}

export interface AnalyzeApiError {
  readonly code: string;
  readonly message: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;
}

export type AnalyzeResponse =
  | {
      readonly success: true;
      readonly result: NormalizedRecognition;
    }
  | {
      readonly success: false;
      readonly error: AnalyzeApiError;
    };

export const SUPPORTED_CLASSIFICATIONS: readonly SupportedClassification[] = [
  "projectile",
  "elevated_projectile",
  "horizontal_launch",
  "vertical_launch",
  "free_fall",
  "simple_pendulum",
  "spring_mass",
];

export function isSupportedClassification(
  classification: ExperimentClassification
): classification is SupportedClassification {
  return (SUPPORTED_CLASSIFICATIONS as readonly string[]).includes(classification);
}

export function getExperimentTitle(classification: ExperimentClassification): string {
  switch (classification) {
    case "projectile":
      return "Projectile Motion";
    case "elevated_projectile":
      return "Elevated Launch";
    case "horizontal_launch":
      return "Horizontal Launch";
    case "vertical_launch":
      return "Vertical Launch";
    case "free_fall":
      return "Free Fall";
    case "simple_pendulum":
      return "Simple Pendulum";
    case "spring_mass":
      return "Spring-Mass System";
    case "unsupported":
      return "Unsupported Experiment";
    case "unrelated":
      return "No Physics Diagram Found";
    case "ambiguous":
      return "Unclear Diagram";
  }
}
