import {
  calculateProjectileState,
  calculateProjectileSummary,
} from "@/lib/physics";
import {
  generatePendulumTrajectory,
  samplePendulumStateAtTime,
} from "@/lib/physics/pendulum";
import {
  calculateSpringPredictions,
  evaluateSpringState,
} from "@/lib/physics/spring";
import type {
  ServerPendulumPhysics,
  ServerProjectilePhysics,
  ServerSpringPhysics,
  ServerTutorPhysicsContext,
  TutorContextSnapshot,
} from "./types";

function cleanNumber(value: number, decimals: number = 4): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Number(value.toFixed(decimals));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function fmt(value: number, decimals: number = 2): string {
  const safe = !Number.isFinite(value) ? 0 : value;
  const rounded = Number(safe.toFixed(decimals));
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(decimals);
}

/**
 * Computes a deterministic key representing the *parameter* configuration of a lab.
 * Intentionally excludes `elapsedTime` and `playbackStatus` so normal animation
 * ticking does not mark prior tutor answers as stale.
 */
export function buildTutorSnapshotKey(snapshot: TutorContextSnapshot): string {
  const discoveryTag = snapshot.activeDiscovery ?? "none";
  if (snapshot.lab === "projectile") {
    const p = snapshot.parameters;
    return [
      "projectile",
      snapshot.environment,
      discoveryTag,
      cleanNumber(p.initialVelocity, 3),
      cleanNumber(p.launchAngle, 3),
      cleanNumber(p.initialHeight, 3),
      cleanNumber(p.gravity, 3),
      cleanNumber(p.mass, 3),
    ].join("|");
  }
  if (snapshot.lab === "pendulum") {
    const p = snapshot.parameters;
    return [
      "pendulum",
      snapshot.environment,
      discoveryTag,
      cleanNumber(p.length, 3),
      cleanNumber(p.releaseAngle, 3),
      cleanNumber(p.mass, 3),
      cleanNumber(p.gravity, 3),
      cleanNumber(p.initialAngularVelocity, 3),
    ].join("|");
  }
  const p = snapshot.parameters;
  return [
    "spring",
    discoveryTag,
    cleanNumber(p.mass, 3),
    cleanNumber(p.springConstant, 3),
    cleanNumber(p.initialDisplacement, 3),
    cleanNumber(p.initialVelocity, 3),
    cleanNumber(p.dampingCoefficient, 3),
  ].join("|");
}

/**
 * Compact human-readable snapshot summary shown with each tutor message
 * and in the live context card.
 */
export function buildTutorSnapshotSummary(snapshot: TutorContextSnapshot): string {
  if (snapshot.lab === "projectile") {
    const p = snapshot.parameters;
    return `${capitalize(snapshot.environment)} · v₀=${fmt(p.initialVelocity, 1)} m/s · θ=${fmt(p.launchAngle, 0)}° · h₀=${fmt(p.initialHeight, 1)} m · m=${fmt(p.mass, 2)} kg`;
  }
  if (snapshot.lab === "pendulum") {
    const p = snapshot.parameters;
    return `${capitalize(snapshot.environment)} · L=${fmt(p.length, 2)} m · θ₀=${fmt(p.releaseAngle, 0)}° · m=${fmt(p.mass, 2)} kg`;
  }
  const p = snapshot.parameters;
  return `m=${fmt(p.mass, 2)} kg · k=${fmt(p.springConstant, 1)} N/m · x₀=${fmt(p.initialDisplacement, 2)} m · c=${fmt(p.dampingCoefficient, 2)} N·s/m`;
}

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Reconstructs the authoritative physics state server-side from validated
 * parameters using the repository's deterministic simulation engines.
 */
export function reconstructServerPhysicsContext(
  snapshot: TutorContextSnapshot
): ServerTutorPhysicsContext {
  if (snapshot.lab === "projectile") {
    return buildServerProjectilePhysics(snapshot);
  }
  if (snapshot.lab === "pendulum") {
    return buildServerPendulumPhysics(snapshot);
  }
  return buildServerSpringPhysics(snapshot);
}

function buildServerProjectilePhysics(
  snapshot: Extract<TutorContextSnapshot, { lab: "projectile" }>
): ServerProjectilePhysics {
  const summary = calculateProjectileSummary(snapshot.parameters);
  const clampedTime = Math.min(Math.max(0, snapshot.elapsedTime), summary.timeOfFlight);
  const state = calculateProjectileState(snapshot.parameters, clampedTime);

  return {
    lab: "projectile",
    environment: snapshot.environment,
    workspace: snapshot.workspace,
    activeDiscovery: snapshot.activeDiscovery,
    parameters: snapshot.parameters,
    elapsedTime: cleanNumber(clampedTime, 3),
    playbackStatus: snapshot.playbackStatus,
    modelNotes:
      "Idealized 2D projectile motion with uniform gravity, flat ground at y = 0, no air resistance, and conserved mechanical energy.",
    predictions: {
      initialVelocityX: cleanNumber(summary.initialVelocityX, 3),
      initialVelocityY: cleanNumber(summary.initialVelocityY, 3),
      timeOfFlight: cleanNumber(summary.timeOfFlight, 3),
      timeToApex: cleanNumber(summary.timeToApex, 3),
      maximumHeight: cleanNumber(summary.maximumHeight, 3),
      horizontalRange: cleanNumber(summary.horizontalRange, 3),
      impactSpeed: cleanNumber(summary.impactSpeed, 3),
      impactAngleDegrees:
        summary.impactAngleDegrees === null ? null : cleanNumber(summary.impactAngleDegrees, 2),
      initialMechanicalEnergy: cleanNumber(summary.initialMechanicalEnergy, 3),
    },
    currentState: {
      x: cleanNumber(state.position.x, 3),
      y: cleanNumber(state.position.y, 3),
      vx: cleanNumber(state.velocity.x, 3),
      vy: cleanNumber(state.velocity.y, 3),
      speed: cleanNumber(state.speed, 3),
      ax: cleanNumber(state.acceleration.x, 3),
      ay: cleanNumber(state.acceleration.y, 3),
      directionDegrees:
        state.directionDegrees === null ? null : cleanNumber(state.directionDegrees, 2),
      kineticEnergy: cleanNumber(state.energy.kinetic, 3),
      potentialEnergy: cleanNumber(state.energy.potential, 3),
      totalEnergy: cleanNumber(state.energy.total, 3),
    },
  };
}

function buildServerPendulumPhysics(
  snapshot: Extract<TutorContextSnapshot, { lab: "pendulum" }>
): ServerPendulumPhysics {
  const trajectory = generatePendulumTrajectory(snapshot.parameters);
  const clampedTime = Math.min(Math.max(0, snapshot.elapsedTime), trajectory.duration);
  const state = samplePendulumStateAtTime(trajectory, clampedTime);
  const p = trajectory.predictions;

  return {
    lab: "pendulum",
    environment: snapshot.environment,
    workspace: snapshot.workspace,
    activeDiscovery: snapshot.activeDiscovery,
    parameters: snapshot.parameters,
    elapsedTime: cleanNumber(clampedTime, 3),
    playbackStatus: snapshot.playbackStatus,
    modelNotes:
      "Ideal nonlinear simple pendulum (d²θ/dt² = -(g/L)sinθ) solved with fixed-step RK4 and exact AGM elliptic period; massless inextensible string, no damping or air drag.",
    predictions: {
      isStationary: p.isStationary,
      nonlinearPeriod: cleanNumber(p.nonlinearPeriod, 4),
      smallAnglePeriod: cleanNumber(p.smallAnglePeriod, 4),
      frequency: cleanNumber(p.frequency, 4),
      approximationErrorPercent: cleanNumber(p.approximationErrorPercent, 2),
      maxHeight: cleanNumber(p.maxHeight, 4),
      maxSpeed: cleanNumber(p.maxSpeed, 4),
      initialEnergy: cleanNumber(p.initialEnergy, 4),
      initialTension: cleanNumber(p.initialTension, 4),
      maxTension: cleanNumber(p.maxTension, 4),
      observationWindow: cleanNumber(p.observationWindow, 3),
    },
    currentState: {
      angleDeg: cleanNumber(state.angleDeg, 2),
      angularVelocity: cleanNumber(state.angularVelocity, 4),
      angularAcceleration: cleanNumber(state.angularAcceleration, 4),
      tangentialVelocity: cleanNumber(state.tangentialVelocity, 4),
      speed: cleanNumber(state.speed, 4),
      tension: cleanNumber(state.tension, 4),
      restoringForce: cleanNumber(state.restoringForce, 4),
      heightAboveLowest: cleanNumber(state.heightAboveLowest, 4),
      kineticEnergy: cleanNumber(state.energy.kinetic, 4),
      potentialEnergy: cleanNumber(state.energy.potential, 4),
      totalEnergy: cleanNumber(state.energy.total, 4),
      smallAngleDeg: cleanNumber(state.smallAngleDeg, 2),
      completedCycles: state.completedCycles,
    },
  };
}

function buildServerSpringPhysics(
  snapshot: Extract<TutorContextSnapshot, { lab: "spring" }>
): ServerSpringPhysics {
  const predictions = calculateSpringPredictions(snapshot.parameters);
  const clampedTime = Math.min(Math.max(0, snapshot.elapsedTime), predictions.observationWindow);
  const state = evaluateSpringState(snapshot.parameters, clampedTime, predictions);

  return {
    lab: "spring",
    workspace: snapshot.workspace,
    activeDiscovery: snapshot.activeDiscovery,
    parameters: snapshot.parameters,
    elapsedTime: cleanNumber(clampedTime, 3),
    playbackStatus: snapshot.playbackStatus,
    modelNotes:
      "Horizontal 1D linear spring-mass-damper (m·x'' + c·x' + k·x = 0) with exact analytical solutions; massless Hookean spring, viscous damping proportional to velocity, no dry friction.",
    predictions: {
      isStationary: predictions.isStationary,
      regime: predictions.regime,
      regimeLabel: predictions.regimeLabel,
      naturalOmega: cleanNumber(predictions.naturalOmega, 4),
      naturalFrequency: cleanNumber(predictions.naturalFrequency, 4),
      naturalPeriod: cleanNumber(predictions.naturalPeriod, 5),
      criticalDamping: cleanNumber(predictions.criticalDamping, 4),
      dampingRatio: cleanNumber(predictions.dampingRatio, 4),
      dampedPeriod:
        predictions.dampedPeriod === null ? null : cleanNumber(predictions.dampedPeriod, 5),
      displacementBound: cleanNumber(predictions.displacementBound, 4),
      maxUndampedSpeed: cleanNumber(predictions.maxUndampedSpeed, 4),
      initialEnergy: cleanNumber(predictions.initialEnergy, 4),
      decayTimeConstant:
        predictions.decayTimeConstant === null
          ? null
          : cleanNumber(predictions.decayTimeConstant, 4),
      observationWindow: cleanNumber(predictions.observationWindow, 3),
    },
    currentState: {
      displacement: cleanNumber(state.displacement, 4),
      velocity: cleanNumber(state.velocity, 4),
      acceleration: cleanNumber(state.acceleration, 4),
      speed: cleanNumber(state.speed, 4),
      springForce: cleanNumber(state.springForce, 4),
      dampingForce: cleanNumber(state.dampingForce, 4),
      netForce: cleanNumber(state.netForce, 4),
      kineticEnergy: cleanNumber(state.energy.kinetic, 4),
      potentialEnergy: cleanNumber(state.energy.potential, 4),
      mechanicalEnergy: cleanNumber(state.energy.mechanical, 4),
      dissipatedEnergy: cleanNumber(state.energy.dissipated, 4),
      dissipatedPower: cleanNumber(state.energy.dissipatedPower, 4),
      completedCycles: state.completedCycles,
    },
  };
}
