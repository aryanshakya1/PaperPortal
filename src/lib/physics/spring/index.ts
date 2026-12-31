export type {
  DampingRegime,
  SpringEnergy,
  SpringParameters,
  SpringPredictions,
  SpringSample,
  SpringState,
  SpringValidationError,
  SpringValidationResult,
} from "./types";

export {
  CRITICAL_ZETA_TOLERANCE,
  DEFAULT_SPRING_PARAMETERS,
  SPRING_BOUNDS,
  assertValidSpringParameters,
  validateSpringParameters,
} from "./validation";

export {
  calculateCriticalDamping,
  calculateSpringPredictions,
  classifyDampingRegime,
  dampingRatioToCoefficient,
  getDampingRegimeLabel,
} from "./physics";

export { evaluateSpringState } from "./solution";

export {
  getNextSpringEquilibriumTime,
  sampleSpringTrajectory,
} from "./trajectory";
