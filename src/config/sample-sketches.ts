export interface SampleSketchConfig {
  readonly id:
    | "projectile-motion"
    | "elevated-launch"
    | "free-fall"
    | "simple-pendulum"
    | "long-pendulum";
  readonly title: string;
  readonly description: string;
  readonly imagePath: string;
  readonly fileName: string;
  readonly labelsSummary: string;
}

/**
 * Original local sample diagrams stored in `public/samples/`.
 * Selecting a sample fetches and decodes the real PNG through the exact
 * same scanner validation and processing pipeline as user uploads.
 */
export const SAMPLE_SKETCHES: readonly SampleSketchConfig[] = [
  {
    id: "projectile-motion",
    title: "Standard Projectile",
    description: "Level launch with angle, initial speed, height, and gravity labeled.",
    imagePath: "/samples/projectile-motion.png",
    fileName: "projectile-motion.png",
    labelsSummary: "v₀ = 20 m/s · θ = 45° · h₀ = 0 m · g = 9.81 m/s²",
  },
  {
    id: "elevated-launch",
    title: "Elevated Launch",
    description: "Platform launch at 10 m height with gravity left unspecified.",
    imagePath: "/samples/elevated-launch.png",
    fileName: "elevated-launch.png",
    labelsSummary: "v₀ = 25 m/s · θ = 30° · h₀ = 10 m",
  },
  {
    id: "free-fall",
    title: "Free Fall",
    description: "Vertical drop from rest showing height and downward gravity.",
    imagePath: "/samples/free-fall.png",
    fileName: "free-fall.png",
    labelsSummary: "v₀ = 0 m/s · h₀ = 45 m · g = 9.81 m/s²",
  },
  {
    id: "simple-pendulum",
    title: "Simple Pendulum",
    description: "Single bob swinging from 30° with length, mass in grams, and gravity.",
    imagePath: "/samples/simple-pendulum.png",
    fileName: "simple-pendulum.png",
    labelsSummary: "L = 1 m · θ = 30° · m = 500 g · g = 9.81 m/s²",
  },
  {
    id: "long-pendulum",
    title: "Long Pendulum",
    description: "200 cm pendulum released from 45° with gravity left unspecified.",
    imagePath: "/samples/long-pendulum.png",
    fileName: "long-pendulum.png",
    labelsSummary: "L = 200 cm · θ = 45° · m = 1 kg",
  },
] as const;
