import type {
  SpringParameters,
  SpringPredictions,
  SpringState,
} from "@/lib/physics/spring";
import { formatScientific } from "@/lib/lab/projectile-lab";
import type { EquationEntry } from "./equations";

export type SpringEquationSection =
  | "governing"
  | "natural"
  | "damping"
  | "solution"
  | "energy";

export interface SpringEquationEntry extends Omit<EquationEntry, "section"> {
  readonly section: SpringEquationSection;
}

export function buildSpringEquationEntries(
  parameters: SpringParameters,
  predictions: SpringPredictions,
  state: SpringState
): SpringEquationEntry[] {
  const { mass: m, springConstant: k, initialDisplacement: x0, initialVelocity: v0, dampingCoefficient: c } =
    parameters;
  const t = state.time;

  let activeSolutionSymbolic = "";
  let activeSolutionSub = "";
  let activeSolutionNote = "";

  if (predictions.regime === "undamped") {
    activeSolutionSymbolic = "x(t) = x_0\\cos(\\omega_0 t) + \\frac{v_0}{\\omega_0}\\sin(\\omega_0 t)";
    activeSolutionSub = `x(${formatScientific(t)}) = ${formatScientific(x0)}\\cos(${formatScientific(predictions.naturalOmega)} \\cdot ${formatScientific(t)}) + \\frac{${formatScientific(v0)}}{${formatScientific(predictions.naturalOmega)}}\\sin(\\cdots)`;
    activeSolutionNote = "Undamped simple harmonic motion retains constant mechanical energy.";
  } else if (predictions.regime === "underdamped" && predictions.dampedOmega !== null) {
    activeSolutionSymbolic = "x(t) = e^{-\\beta t}\\bigl(A\\cos\\omega_d t + B\\sin\\omega_d t\\bigr)";
    activeSolutionSub = `\\beta = ${formatScientific(predictions.decayBeta)}\\text{ s}^{-1}, \\quad \\omega_d = ${formatScientific(predictions.dampedOmega)}\\text{ rad/s}`;
    activeSolutionNote = "Exponential envelope decays while oscillating at damped frequency ω_d < ω₀.";
  } else if (predictions.regime === "critical") {
    activeSolutionSymbolic = "x(t) = \\bigl(x_0 + (v_0 + \\beta x_0)t\\bigr)e^{-\\beta t}";
    activeSolutionSub = `\\beta = ${formatScientific(predictions.decayBeta)}\\text{ s}^{-1}, \\quad t = ${formatScientific(t)}\\text{ s}`;
    activeSolutionNote = "Repeated-root solution (ζ = 1); no oscillation period is defined.";
  } else {
    activeSolutionSymbolic = "x(t) = C_1 e^{r_1 t} + C_2 e^{r_2 t}";
    activeSolutionSub = `\\zeta = ${formatScientific(predictions.dampingRatio)}, \\quad t = ${formatScientific(t)}\\text{ s}`;
    activeSolutionNote = "Two distinct negative real roots (ζ > 1); returns gradually without repeated oscillation.";
  }

  return [
    // Governing forces
    {
      id: "fs",
      section: "governing",
      title: "Spring restoring force",
      description: "Hooke's law force proportional and opposite to displacement.",
      symbolicLatex: "F_s = -kx",
      substitutionLatex: `F_s = -(${formatScientific(k)})(${formatScientific(state.displacement, 3)})`,
      resultLatex: `F_s \\approx ${formatScientific(state.springForce)}\\text{ N}`,
      isInstantaneous: true,
      badgeLabel: "Force",
    },
    {
      id: "fd",
      section: "governing",
      title: "Viscous damping force",
      description: "Opposes velocity directly; vanishes whenever v = 0 m/s.",
      symbolicLatex: "F_d = -cv",
      substitutionLatex: `F_d = -(${formatScientific(c, 3)})(${formatScientific(state.velocity, 3)})`,
      resultLatex: `F_d \\approx ${formatScientific(state.dampingForce)}\\text{ N}`,
      isInstantaneous: true,
      badgeLabel: "Force",
    },
    {
      id: "ode",
      section: "governing",
      title: "Equation of motion",
      description: "Newton's second law combining elastic and viscous forces.",
      symbolicLatex: "m\\frac{d^2x}{dt^2} + c\\frac{dx}{dt} + kx = 0",
      substitutionLatex: `a = \\frac{${formatScientific(state.springForce)} + (${formatScientific(state.dampingForce)})}{${formatScientific(m)}}`,
      resultLatex: `a \\approx ${formatScientific(state.acceleration)}\\text{ m/s}^2`,
      isInstantaneous: true,
      badgeLabel: "Model",
    },

    // Natural oscillation
    {
      id: "w0",
      section: "natural",
      title: "Natural angular frequency",
      description: "Determined solely by stiffness k and mass m.",
      symbolicLatex: "\\omega_0 = \\sqrt{\\frac{k}{m}}",
      substitutionLatex: `\\omega_0 = \\sqrt{\\frac{${formatScientific(k)}}{${formatScientific(m)}}}`,
      resultLatex: `\\omega_0 \\approx ${formatScientific(predictions.naturalOmega, 3)}\\text{ rad/s}`,
      isInstantaneous: false,
      badgeLabel: "Predicted",
    },
    {
      id: "t0",
      section: "natural",
      title: "Natural period & frequency",
      description: "Period of the ideal undamped reference oscillator.",
      symbolicLatex: "T_0 = 2\\pi\\sqrt{\\frac{m}{k}}, \\quad f_0 = \\frac{1}{T_0}",
      substitutionLatex: `T_0 = 2\\pi\\sqrt{\\frac{${formatScientific(m)}}{${formatScientific(k)}}}`,
      resultLatex: `T_0 \\approx ${formatScientific(predictions.naturalPeriod, 3)}\\text{ s} \\; (f_0 \\approx ${formatScientific(predictions.naturalFrequency, 3)}\\text{ Hz})`,
      isInstantaneous: false,
      badgeLabel: "Predicted",
    },

    // Damping parameters
    {
      id: "cc",
      section: "damping",
      title: "Critical damping coefficient",
      description: "Boundary coefficient separating oscillatory and non-oscillatory decay.",
      symbolicLatex: "c_c = 2\\sqrt{mk}",
      substitutionLatex: `c_c = 2\\sqrt{(${formatScientific(m)})(${formatScientific(k)})}`,
      resultLatex: `c_c \\approx ${formatScientific(predictions.criticalDamping, 3)}\\text{ N}\\cdot\\text{s/m}`,
      isInstantaneous: false,
      badgeLabel: "Damping",
    },
    {
      id: "zeta",
      section: "damping",
      title: "Damping ratio & classification",
      description: `Active regime: ${predictions.regimeLabel}.`,
      symbolicLatex: "\\zeta = \\frac{c}{c_c}, \\quad \\beta = \\frac{c}{2m}",
      substitutionLatex: `\\zeta = \\frac{${formatScientific(c, 3)}}{${formatScientific(predictions.criticalDamping, 3)}}`,
      resultLatex: `\\zeta \\approx ${formatScientific(predictions.dampingRatio, 3)} \\; (\\text{${predictions.regimeLabel}})`,
      isInstantaneous: false,
      badgeLabel: "Damping",
    },

    // Active analytical solution
    {
      id: "active-sol",
      section: "solution",
      title: `Active solution (${predictions.regimeLabel})`,
      description: "Exact closed-form displacement evaluated at elapsed time t.",
      symbolicLatex: activeSolutionSymbolic,
      substitutionLatex: activeSolutionSub,
      resultLatex: `x(${formatScientific(t)}) \\approx ${formatScientific(state.displacement, 3)}\\text{ m}, \\; v \\approx ${formatScientific(state.velocity, 3)}\\text{ m/s}`,
      isInstantaneous: true,
      badgeLabel: "Live (t)",
      assumptionNote: activeSolutionNote,
    },

    // Energy
    {
      id: "ke",
      section: "energy",
      title: "Kinetic energy",
      description: "Energy of the moving mass block.",
      symbolicLatex: "KE = \\tfrac{1}{2}mv^2",
      substitutionLatex: `KE = \\tfrac{1}{2}(${formatScientific(m)})(${formatScientific(state.velocity, 3)})^2`,
      resultLatex: `KE \\approx ${formatScientific(state.energy.kinetic, 3)}\\text{ J}`,
      isInstantaneous: true,
      badgeLabel: "Energy",
    },
    {
      id: "pe",
      section: "energy",
      title: "Elastic potential energy",
      description: "Energy stored in the stretched or compressed spring.",
      symbolicLatex: "PE = \\tfrac{1}{2}kx^2",
      substitutionLatex: `PE = \\tfrac{1}{2}(${formatScientific(k)})(${formatScientific(state.displacement, 3)})^2`,
      resultLatex: `PE \\approx ${formatScientific(state.energy.potential, 3)}\\text{ J}`,
      isInstantaneous: true,
      badgeLabel: "Energy",
    },
    {
      id: "ediss",
      section: "energy",
      title: "Dissipated energy & power",
      description: "Mechanical energy transferred to thermal energy inside the damper.",
      symbolicLatex: "E_{\\text{diss}} = E_0 - (KE + PE), \\quad P_{\\text{diss}} = cv^2",
      substitutionLatex: `E_{\\text{diss}} = ${formatScientific(state.energy.initial, 3)} - ${formatScientific(state.energy.mechanical, 3)}`,
      resultLatex: `E_{\\text{diss}} \\approx ${formatScientific(state.energy.dissipated, 3)}\\text{ J} \\; (P \\approx ${formatScientific(state.energy.dissipatedPower, 3)}\\text{ W})`,
      isInstantaneous: true,
      badgeLabel: "Energy",
    },
  ];
}
