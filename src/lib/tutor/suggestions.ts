import type { TutorContextSnapshot } from "./types";

/**
 * Deterministic, zero-API smart question suggestions tailored to the
 * active laboratory, workspace tab, and physical regime.
 */
export function getTutorSuggestions(snapshot: TutorContextSnapshot): readonly string[] {
  if (snapshot.lab === "projectile") {
    if (snapshot.workspace === "graphs") {
      return [
        "Explain the trajectory and velocity graphs here.",
        "Why is vertical velocity zero at the apex?",
        "What happens if I double the initial velocity?",
      ];
    }
    if (snapshot.workspace === "compare") {
      return [
        "Why does the projectile travel farther on the Moon?",
        "How does gravity change the flight time?",
        "Does mass affect the horizontal range?",
      ];
    }
    return [
      "Why is my projectile travelling this horizontal range?",
      "Why is vertical velocity zero at the apex?",
      "What happens if I double the initial velocity?",
      "Does mass affect the range?",
    ];
  }

  if (snapshot.lab === "pendulum") {
    const absAngle = Math.abs(snapshot.parameters.releaseAngle);
    if (absAngle >= 25) {
      return [
        "Why is the small-angle approximation inaccurate here?",
        "Why does increasing length increase the period?",
        "Does bob mass affect the period?",
        "Why is speed maximum at the lowest point?",
      ];
    }
    return [
      "Why does increasing length increase the period?",
      "Does bob mass affect the period?",
      "Why is speed maximum at the lowest point?",
      "What happens if I switch to the Moon?",
    ];
  }

  // Spring-mass oscillator
  const c = snapshot.parameters.dampingCoefficient;
  const k = snapshot.parameters.springConstant;
  const m = snapshot.parameters.mass;
  const critical = 2 * Math.sqrt(m * k);
  const zeta = critical > 0 ? c / critical : 0;

  if (zeta > 0.001 && zeta < 0.995) {
    return [
      "Why is the phase-space trajectory a spiral?",
      "Where does the mechanical energy go?",
      "What happens at critical damping?",
      "What happens if I quadruple stiffness?",
    ];
  }
  if (zeta >= 0.995) {
    return [
      "Explain why this spring does not oscillate.",
      "Where does the mechanical energy go?",
      "What happens if I reduce damping to zero?",
      "Why does mass affect the natural period?",
    ];
  }
  return [
    "Why is my spring oscillating?",
    "Why is the net force zero while the mass is moving?",
    "What happens if I quadruple stiffness?",
    "Why does mass affect the period?",
  ];
}
