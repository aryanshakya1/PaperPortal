import type { GravityPresetId, ProjectileParameters } from "@/lib/physics";
import type { PendulumParameters } from "@/lib/physics/pendulum";
import type { DampingRegime, SpringParameters } from "@/lib/physics/spring";

export type TutorLabId = "projectile" | "pendulum" | "spring";

export type TutorWorkspace = "simulation" | "compare" | "graphs" | "equations";

export interface TutorEquation {
  readonly label: string;
  readonly latex: string;
}

export interface TutorGroundedQuantity {
  readonly id: string;
  readonly label: string;
  readonly formatted: string;
  readonly unit: string;
  readonly source: "current" | "proposed";
}

export interface ProjectileTutorSnapshot {
  readonly lab: "projectile";
  readonly workspace: TutorWorkspace;
  readonly environment: string;
  readonly parameters: ProjectileParameters;
  readonly elapsedTime: number;
  readonly playbackStatus: string;
  readonly activeDiscovery: string | null;
}

export interface PendulumTutorSnapshot {
  readonly lab: "pendulum";
  readonly workspace: TutorWorkspace;
  readonly environment: string;
  readonly parameters: {
    readonly length: number;
    readonly releaseAngle: number;
    readonly mass: number;
    readonly gravity: number;
    readonly initialAngularVelocity: number;
  };
  readonly elapsedTime: number;
  readonly playbackStatus: string;
  readonly activeDiscovery: string | null;
}

export interface SpringTutorSnapshot {
  readonly lab: "spring";
  readonly workspace: TutorWorkspace;
  readonly parameters: SpringParameters;
  readonly elapsedTime: number;
  readonly playbackStatus: string;
  readonly activeDiscovery: string | null;
}

export type TutorContextSnapshot =
  | ProjectileTutorSnapshot
  | PendulumTutorSnapshot
  | SpringTutorSnapshot;

/**
 * Authoritative physics state computed deterministically on the server from
 * validated snapshot parameters. Never trusts client telemetry.
 */
export interface ServerProjectilePhysics {
  readonly lab: "projectile";
  readonly environment: string;
  readonly workspace: TutorWorkspace;
  readonly activeDiscovery: string | null;
  readonly parameters: ProjectileParameters;
  readonly elapsedTime: number;
  readonly playbackStatus: string;
  readonly modelNotes: string;
  readonly predictions: {
    readonly initialVelocityX: number;
    readonly initialVelocityY: number;
    readonly timeOfFlight: number;
    readonly timeToApex: number;
    readonly maximumHeight: number;
    readonly horizontalRange: number;
    readonly impactSpeed: number;
    readonly impactAngleDegrees: number | null;
    readonly initialMechanicalEnergy: number;
  };
  readonly currentState: {
    readonly x: number;
    readonly y: number;
    readonly vx: number;
    readonly vy: number;
    readonly speed: number;
    readonly ax: number;
    readonly ay: number;
    readonly directionDegrees: number | null;
    readonly kineticEnergy: number;
    readonly potentialEnergy: number;
    readonly totalEnergy: number;
  };
}

export interface ServerPendulumPhysics {
  readonly lab: "pendulum";
  readonly environment: string;
  readonly workspace: TutorWorkspace;
  readonly activeDiscovery: string | null;
  readonly parameters: {
    readonly length: number;
    readonly releaseAngle: number;
    readonly mass: number;
    readonly gravity: number;
    readonly initialAngularVelocity: number;
  };
  readonly elapsedTime: number;
  readonly playbackStatus: string;
  readonly modelNotes: string;
  readonly predictions: {
    readonly isStationary: boolean;
    readonly nonlinearPeriod: number;
    readonly smallAnglePeriod: number;
    readonly frequency: number;
    readonly approximationErrorPercent: number;
    readonly maxHeight: number;
    readonly maxSpeed: number;
    readonly initialEnergy: number;
    readonly initialTension: number;
    readonly maxTension: number;
    readonly observationWindow: number;
  };
  readonly currentState: {
    readonly angleDeg: number;
    readonly angularVelocity: number;
    readonly angularAcceleration: number;
    readonly tangentialVelocity: number;
    readonly speed: number;
    readonly tension: number;
    readonly restoringForce: number;
    readonly heightAboveLowest: number;
    readonly kineticEnergy: number;
    readonly potentialEnergy: number;
    readonly totalEnergy: number;
    readonly smallAngleDeg: number;
    readonly completedCycles: number;
  };
}

export interface ServerSpringPhysics {
  readonly lab: "spring";
  readonly workspace: TutorWorkspace;
  readonly activeDiscovery: string | null;
  readonly parameters: SpringParameters;
  readonly elapsedTime: number;
  readonly playbackStatus: string;
  readonly modelNotes: string;
  readonly predictions: {
    readonly isStationary: boolean;
    readonly regime: DampingRegime;
    readonly regimeLabel: string;
    readonly naturalOmega: number;
    readonly naturalFrequency: number;
    readonly naturalPeriod: number;
    readonly criticalDamping: number;
    readonly dampingRatio: number;
    readonly dampedPeriod: number | null;
    readonly displacementBound: number;
    readonly maxUndampedSpeed: number;
    readonly initialEnergy: number;
    readonly decayTimeConstant: number | null;
    readonly observationWindow: number;
  };
  readonly currentState: {
    readonly displacement: number;
    readonly velocity: number;
    readonly acceleration: number;
    readonly speed: number;
    readonly springForce: number;
    readonly dampingForce: number;
    readonly netForce: number;
    readonly kineticEnergy: number;
    readonly potentialEnergy: number;
    readonly mechanicalEnergy: number;
    readonly dissipatedEnergy: number;
    readonly dissipatedPower: number;
    readonly completedCycles: number;
  };
}

export type ServerTutorPhysicsContext =
  | ServerProjectilePhysics
  | ServerPendulumPhysics
  | ServerSpringPhysics;

export interface RawExperimentProposal {
  readonly title: string;
  readonly reason: string;
  readonly changes: {
    readonly initialVelocity?: number;
    readonly launchAngle?: number;
    readonly initialHeight?: number;
    readonly gravity?: number;
    readonly mass?: number;
    readonly environmentPreset?: GravityPresetId;
    readonly length?: number;
    readonly releaseAngle?: number;
    readonly initialAngularVelocity?: number;
    readonly springConstant?: number;
    readonly initialDisplacement?: number;
    readonly dampingCoefficient?: number;
  };
}

export interface ExperimentChangeRow {
  readonly key: string;
  readonly label: string;
  readonly before: string;
  readonly after: string;
}

export interface ExperimentPredictionRow {
  readonly label: string;
  readonly before: string;
  readonly after: string;
}

export type ValidatedExperimentPatch =
  | {
      readonly lab: "projectile";
      readonly nextParameters: ProjectileParameters;
      readonly nextEnvironment?: GravityPresetId;
    }
  | {
      readonly lab: "pendulum";
      readonly nextParameters: PendulumParameters;
      readonly nextEnvironment?: GravityPresetId;
    }
  | {
      readonly lab: "spring";
      readonly nextParameters: SpringParameters;
    };

export interface ValidatedExperimentAction {
  readonly id: string;
  readonly title: string;
  readonly reason: string;
  readonly changes: readonly ExperimentChangeRow[];
  readonly predictions: readonly ExperimentPredictionRow[];
  readonly patch: ValidatedExperimentPatch;
  /** Key representing the exact parameter state this action was generated against. */
  readonly sourceStateKey: string;
}

export interface TutorHistoryEntry {
  readonly role: "user" | "assistant";
  readonly content: string;
}

export interface TutorAnswerPayload {
  readonly answer: string;
  readonly equations: readonly TutorEquation[];
  readonly experiment: ValidatedExperimentAction | null;
  readonly followUpQuestions: readonly string[];
  readonly groundedQuantities?: readonly TutorGroundedQuantity[];
  readonly unitWarning?: string | null;
}

export interface TutorApiErrorBody {
  readonly code: string;
  readonly message: string;
  readonly retryable: boolean;
  readonly retryAfterSeconds?: number;
}

export type TutorApiResponse =
  | { readonly success: true; readonly result: TutorAnswerPayload }
  | { readonly success: false; readonly error: TutorApiErrorBody };

export interface TutorChatMessage {
  readonly id: string;
  readonly role: "user" | "assistant";
  readonly content: string;
  readonly createdAt: number;
  /** Snapshot of the laboratory parameters at the moment this message was sent. */
  readonly snapshotKey: string;
  readonly snapshotSummary: string;
  readonly equations?: readonly TutorEquation[];
  readonly experiment?: ValidatedExperimentAction | null;
  readonly followUpQuestions?: readonly string[];
  readonly groundedQuantities?: readonly TutorGroundedQuantity[];
  readonly unitWarning?: string | null;
  readonly applied?: boolean;
  readonly undone?: boolean;
  readonly error?: TutorApiErrorBody;
}
