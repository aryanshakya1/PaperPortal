import { degreesToRadians } from "@/lib/physics";
import type {
  PendulumParameters,
  PendulumPredictions,
  PendulumState,
} from "@/lib/physics/pendulum";
import { formatScientific } from "@/lib/lab/projectile-lab";
import type { EquationEntry } from "./equations";

export type PendulumEquationSection =
  | "governing"
  | "period"
  | "kinematics"
  | "energy-forces";

export interface PendulumEquationEntry extends Omit<EquationEntry, "section"> {
  readonly section: PendulumEquationSection;
}

/**
 * Generates trusted KaTeX expressions using exact results from the nonlinear pendulum engine.
 */
export function buildPendulumEquationEntries(
  parameters: PendulumParameters,
  predictions: PendulumPredictions,
  state: PendulumState
): PendulumEquationEntry[] {
  const { length: L, releaseAngle: deg0, mass: m, gravity: g } = parameters;
  const theta0Rad = degreesToRadians(deg0);
  const k = Math.sin(Math.abs(theta0Rad) / 2);
  const t = state.time;

  return [
    // Governing physics
    {
      id: "ode",
      section: "governing",
      title: "Nonlinear equation of motion",
      description: "Restoring torque from gravity pulls the bob back toward downward vertical.",
      symbolicLatex: "\\frac{d^2\\theta}{dt^2} = -\\frac{g}{L}\\sin(\\theta)",
      substitutionLatex: `\\alpha(${formatScientific(t)}) = -\\frac{${formatScientific(g)}}{${formatScientific(L)}}\\sin(${formatScientific(state.angleDeg, 1)}^\\circ)`,
      resultLatex: `\\alpha \\approx ${formatScientific(state.angularAcceleration)}\\text{ rad/s}^2`,
      isInstantaneous: true,
      badgeLabel: "Live (t)",
    },
    {
      id: "small-angle-approx",
      section: "governing",
      title: "Small-angle approximation",
      description: "Valid only for small amplitudes (sin θ ≈ θ in radians).",
      symbolicLatex: "\\theta_{\\text{approx}}(t) = \\theta_0 \\cos\\!\\left(\\sqrt{\\frac{g}{L}}\\,t\\right)",
      substitutionLatex: `\\theta_{\\text{approx}}(${formatScientific(t)}) = ${formatScientific(deg0, 1)}^\\circ \\cos\\!\\left(\\sqrt{\\frac{${formatScientific(g)}}{${formatScientific(L)}}} \\cdot ${formatScientific(t)}\\right)`,
      resultLatex: `\\theta_{\\text{approx}} \\approx ${formatScientific(state.smallAngleDeg, 1)}^\\circ`,
      isInstantaneous: true,
      badgeLabel: "Approx",
      assumptionNote: "Angles inside trigonometric and linear approximations use radians internally.",
    },

    // Period calculations
    {
      id: "t-small",
      section: "period",
      title: "Small-angle period",
      description: "Limiting harmonic period independent of release amplitude.",
      symbolicLatex: "T_{\\text{small}} = 2\\pi\\sqrt{\\frac{L}{g}}",
      substitutionLatex: `T_{\\text{small}} = 2\\pi\\sqrt{\\frac{${formatScientific(L)}}{${formatScientific(g)}}}`,
      resultLatex: `T_{\\text{small}} \\approx ${formatScientific(predictions.smallAnglePeriod, 3)}\\text{ s}`,
      isInstantaneous: false,
      badgeLabel: "Approx",
    },
    {
      id: "t-nonlin",
      section: "period",
      title: "Nonlinear period (exact)",
      description: "Accounts for large-amplitude lengthening using the elliptic integral K(k).",
      symbolicLatex: "T = 4\\sqrt{\\frac{L}{g}}\\,K(k), \\quad k = \\sin\\!\\left(\\frac{|\\theta_0|}{2}\\right)",
      substitutionLatex: `k = ${formatScientific(k, 4)}, \\quad T = 4\\sqrt{\\frac{${formatScientific(L)}}{${formatScientific(g)}}} K(${formatScientific(k, 3)})`,
      resultLatex: `T \\approx ${formatScientific(predictions.nonlinearPeriod, 3)}\\text{ s} \\; (\\text{period err: } ${formatScientific(predictions.approximationErrorPercent)}\\%)`,
      isInstantaneous: false,
      badgeLabel: "Period",
      assumptionNote: predictions.isStationary
        ? "At 0° release angle, this equals the small-amplitude limiting period."
        : "Small-angle period error compares |T_nonlin − T_small| / T_nonlin.",
    },

    // Instantaneous motion
    {
      id: "speed",
      section: "kinematics",
      title: "Tangential speed",
      description: "Bob speed along the circular arc from the numerical RK4 state.",
      symbolicLatex: "v(t) = L|\\omega(t)|",
      substitutionLatex: `v(${formatScientific(t)}) = ${formatScientific(L)} \\cdot |${formatScientific(state.angularVelocity)}|`,
      resultLatex: `v \\approx ${formatScientific(state.speed)}\\text{ m/s}`,
      isInstantaneous: true,
      badgeLabel: "Live (t)",
    },
    {
      id: "height",
      section: "kinematics",
      title: "Height above lowest point",
      description: "Vertical rise of the bob relative to equilibrium (θ = 0°).",
      symbolicLatex: "h(t) = L(1 - \\cos\\theta)",
      substitutionLatex: `h(${formatScientific(t)}) = ${formatScientific(L)}(1 - \\cos ${formatScientific(state.angleDeg, 1)}^\\circ)`,
      resultLatex: `h \\approx ${formatScientific(state.heightAboveLowest, 3)}\\text{ m}`,
      isInstantaneous: true,
      badgeLabel: "Live (t)",
    },
    {
      id: "vmax",
      section: "kinematics",
      title: "Maximum speed",
      description: "Peak speed achieved when passing through the lowest point.",
      symbolicLatex: "v_{\\max} = \\sqrt{2gL(1 - \\cos\\theta_0)}",
      substitutionLatex: `v_{\\max} = \\sqrt{2(${formatScientific(g)})(${formatScientific(L)})(1 - \\cos ${formatScientific(deg0, 1)}^\\circ)}`,
      resultLatex: `v_{\\max} \\approx ${formatScientific(predictions.maxSpeed, 3)}\\text{ m/s}`,
      isInstantaneous: false,
      badgeLabel: "Predicted",
    },

    // Energy & Forces
    {
      id: "ke",
      section: "energy-forces",
      title: "Kinetic energy",
      description: "Energy of motion at elapsed time t.",
      symbolicLatex: "KE = \\tfrac{1}{2}mL^2\\omega^2",
      substitutionLatex: `KE = \\tfrac{1}{2}(${formatScientific(m)})(${formatScientific(L)})^2(${formatScientific(state.angularVelocity)})^2`,
      resultLatex: `KE \\approx ${formatScientific(state.energy.kinetic, 3)}\\text{ J}`,
      isInstantaneous: true,
      badgeLabel: "Energy",
    },
    {
      id: "pe",
      section: "energy-forces",
      title: "Gravitational potential energy",
      description: "Stored energy relative to the lowest point (h = 0 m).",
      symbolicLatex: "PE = mgL(1 - \\cos\\theta)",
      substitutionLatex: `PE = (${formatScientific(m)})(${formatScientific(g)})(${formatScientific(L)})(1 - \\cos ${formatScientific(state.angleDeg, 1)}^\\circ)`,
      resultLatex: `PE \\approx ${formatScientific(state.energy.potential, 3)}\\text{ J}`,
      isInstantaneous: true,
      badgeLabel: "Energy",
    },
    {
      id: "total-e",
      section: "energy-forces",
      title: "Total mechanical energy",
      description: "Conserved sum of kinetic and potential energy (ideal frictionless model).",
      symbolicLatex: "E = KE + PE",
      substitutionLatex: `E = ${formatScientific(state.energy.kinetic, 3)} + ${formatScientific(state.energy.potential, 3)}`,
      resultLatex: `E \\approx ${formatScientific(state.energy.total, 3)}\\text{ J}`,
      isInstantaneous: true,
      badgeLabel: "Energy",
    },
    {
      id: "tension",
      section: "energy-forces",
      title: "String tension",
      description: "Radial force supporting the bob's weight and centripetal acceleration.",
      symbolicLatex: "F_T = m(g\\cos\\theta + L\\omega^2)",
      substitutionLatex: `F_T = ${formatScientific(m)}\\bigl(${formatScientific(g)}\\cos ${formatScientific(state.angleDeg, 1)}^\\circ + ${formatScientific(L)}(${formatScientific(state.angularVelocity)})^2\\bigr)`,
      resultLatex: `F_T \\approx ${formatScientific(state.tension, 3)}\\text{ N}`,
      isInstantaneous: true,
      badgeLabel: "Force",
    },
    {
      id: "restoring",
      section: "energy-forces",
      title: "Tangential restoring force",
      description: "Tangential component of gravity pulling the bob toward equilibrium (not an extra independent force).",
      symbolicLatex: "F_t = -mg\\sin\\theta",
      substitutionLatex: `F_t = -(${formatScientific(m)})(${formatScientific(g)})\\sin(${formatScientific(state.angleDeg, 1)}^\\circ)`,
      resultLatex: `F_t \\approx ${formatScientific(state.restoringForce, 3)}\\text{ N}`,
      isInstantaneous: true,
      badgeLabel: "Force",
    },
  ];
}
