# PaperPortal — Architecture

## Application Architecture

PaperPortal uses **Next.js App Router** with TypeScript in strict mode, organized under `src/` with the `@/*` import alias:

```text
src/
  app/
    globals.css          # Tailwind v4 + CSS design tokens
    icon.svg             # Custom SVG favicon
    layout.tsx           # Root layout, fonts, metadata
    page.tsx             # Server-rendered homepage composition
    lab/projectile/
      page.tsx           # Interactive Projectile Motion Lab route
    scan/
      page.tsx           # Local Sketch Scanner route
  hooks/
    useCamera.ts         # Explicit video-only camera lifecycle & cleanup
    useImageProcessor.ts # Local ImageBitmap decode & JPEG preparation hook
    useSimulationClock.ts # Timestamp-based rAF clock with visibility auto-pause
  components/
    scanner/             # ScannerClient, UploadDropzone, CameraCapture, ImageEditor, ImageCropper, PreparedImageSummary, ScannerTips, SampleSketches, ScannerHeader
    lab/                 # LabHeader, ParameterPanel, EnvironmentSelector, ProjectileCanvas, PlaybackBar, TelemetryBar, EnergyDistribution, ModelAssumptionsModal, ProjectileLabClient
      environments/      # Deterministic procedural planetary SVG backgrounds
    layout/              # Header, Footer
    landing/             # Hero, ProjectilePreview, ExperimentGallery, HowItWorks, AboutSection
    ui/                  # Logo, Button
    illustrations/       # Original scientific SVGs
  lib/
    physics/             # Pure deterministic physics engine (no UI imports)
      constants.ts       # Gravity presets, defaults, MVP bounds
      types.ts           # Readonly SI-unit data structures
      validation.ts      # Runtime parameter & sample-count validation
      projectile.ts      # Analytical summary & state calculations
      trajectory.ts      # Deterministic index-based trajectory sampling
      index.ts           # Public barrel export
    visualization/
      coordinates.ts     # Pure true-scale world↔screen mapper & nice ticks
    utils.ts             # Shared class name helper (cn)
  config/
    experiments.ts       # Experiment catalog metadata
```

Static export is intentionally **not** enabled so later phases can add Next.js Route Handlers (`src/app/api/*`) for server-side Gemini calls.

## Server and Client Boundaries

- **React Server Components (default):** Root layout, homepage shell, static sections (`Hero` wrapper, `ExperimentGallery`, `HowItWorks`, `AboutSection`, `Footer`), and SVG illustrations.
- **Client Components (`"use client"`):** Strictly limited to interactive islands:
  - `Header` (mobile navigation drawer state, Escape key handling)
  - `ProjectilePreview` (sliders, elapsed-time `requestAnimationFrame` loop, live readouts)

## Separation of Calculations and Visualization

All physics math lives in pure TypeScript modules under `src/lib/physics/`. In Phase 01, `src/lib/physics/projectile-preview.ts` provides:
- Unit conversion (`degreesToRadians`)
- Analytical summary values (`flightTime`, `range`, `maxHeight`)
- Instantaneous position (`getProjectilePositionAtTime`)
- Sampled trajectory points for rendering (`sampleTrajectory`)
- Input clamping and validation constants

No React, DOM, or animation frame code exists inside `src/lib/physics/`.

## Future Gemini Integration (Phases 05 & 09)

- All multimodal recognition and AI tutor calls will execute in **Next.js server route handlers**.
- Secrets (`GEMINI_API_KEY`, `GEMINI_MODEL`) will remain strictly server-side — never exposed via `NEXT_PUBLIC_` variables.
- Structured JSON responses will be validated before populating any simulation state.
- Users will review and confirm extracted parameters before running a simulation.

## Future Local Storage Strategy (Phase 10)

Saved experiments and shareable configurations will use browser `localStorage` and URL query parameters (local-first), avoiding backend database complexity during the hackathon.

## Security Principles

- `.env`, `.env.local`, and `.env.*.local` are ignored by Git.
- `.env.example` contains only empty variable names.
- Strict TypeScript mode prevents accidental `any` drift.
- No unsafe HTML injection (`dangerouslySetInnerHTML`) is used.
