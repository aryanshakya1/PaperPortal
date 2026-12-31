# PaperPortal — System Architecture

PaperPortal uses **Next.js 16 (App Router)**, **React 19**, and **TypeScript (strict mode)** organized under `src/` with the `@/*` import alias.

![PaperPortal System Architecture](assets/diagrams/system-architecture.svg)

## 1. Guiding Principle

**Probabilistic AI interprets; deterministic code computes.**

- **Google Gemini** (`@google/genai`, server-only) recognizes handwritten diagrams and explains concepts in natural language.
- **Pure TypeScript physics engines** (`src/lib/physics/`) own every numerical result, trajectory, force, energy calculation, unit conversion, and experiment prediction.
- **Students stay in control**: recognized parameters are editable before launch, and AI-suggested experiment changes require an explicit **Apply** click (with **Undo** and stale-action protection).

## 2. Actual Repository Layout

```text
src/
  app/
    page.tsx                 # Landing page with interactive projectile preview
    not-found.tsx            # Branded 404 recovery page
    layout.tsx               # Root layout, metadata, global KaTeX & Tailwind styles
    globals.css              # Tailwind CSS v4 + design tokens
    icon.svg                 # Custom SVG favicon
    scan/page.tsx            # Sketch scanner & recognition review route
    lab/
      projectile/page.tsx    # Projectile Motion Laboratory
      pendulum/page.tsx      # Simple Pendulum Laboratory
      spring/page.tsx        # Spring-Mass Oscillator Laboratory
    api/
      analyze/route.ts       # POST /api/analyze (Gemini Vision sketch recognition)
      tutor/route.ts         # POST /api/tutor (Ask PaperPortal grounded AI tutor)
  components/
    landing/                 # Hero, ProjectilePreview, ExperimentGallery, HowItWorks, AboutSection
    layout/                  # Header, Footer
    scanner/                 # UploadDropzone, CameraCapture, ImageEditor, SampleSketches, etc.
    lab/                     # Shared LabHeader, EnvironmentSelector, EnergyDistribution, compare/, graphs/, equations/, discoveries/
      pendulum/              # PendulumCanvas, parameter/telemetry/playback/compare/graphs/equations
      spring/                # SpringCanvas, damping controls, phase space, compare/graphs/equations
    tutor/                   # TutorPanel, TutorMessage, TutorExperimentCard, TutorComposer
    illustrations/           # Original scientific SVG illustrations
    ui/                      # Logo, Button
  hooks/
    useCamera.ts             # Browser camera lifecycle & cleanup
    useImageProcessor.ts     # Local decode, crop, rotate & JPEG preparation
    useSimulationClock.ts    # Timestamp-based rAF clock with visibility pause
    useTutor.ts              # Per-lab in-memory tutor state, abort & stale guards
  lib/
    physics/                 # Pure SI-unit engines (zero React/DOM/AI deps)
      projectile.ts, trajectory.ts, validation.ts, constants.ts
      pendulum/              # RK4 integrator, AGM elliptic integral K(k), energy
      spring/                # Analytical undamped/underdamped/critical/overdamped ODE
    visualization/           # Equal-scale coordinates, pendulum & spring SVG geometry
    ai/                      # gemini.ts, analyze-diagram.ts, ask-tutor.ts, errors.ts
    recognition/             # Zod schemas, SI unit conversion, lab URL transfer
    tutor/                   # Context snapshots, quantity registry, contradiction checks, experiment actions
    discovery/               # Guided discovery scenarios (projectile, pendulum, spring)
    lab/                     # Lab reducers, playback helpers & number formatting
    scanner/                 # Client validation & image preparation helpers
    server/                  # JPEG magic-byte validation & in-memory rate limiter
  config/
    experiments.ts           # Experiment catalog metadata
tests/unit/                  # 25 Vitest test files (169 passing tests)
public/samples/              # 7 original notebook-style sample sketch PNGs
```

Static export is intentionally **disabled** so `/api/analyze` and `/api/tutor` run as server-side Node.js Route Handlers.

## 3. Client & Server Boundaries

- **React Server Components (default):** Root layout, landing shell, static sections, `not-found.tsx`, and SVG illustrations.
- **Client Components (`"use client"`):** Interactive scanner controls, laboratory workspaces, Recharts graphs, KaTeX expressions, simulation clocks (`requestAnimationFrame`), and the `Ask PaperPortal` drawer/bottom sheet.
- **Node.js Route Handlers:**
  - `POST /api/analyze`: Validates multipart JPEG uploads (size + magic bytes), applies sliding-window rate limiting (`5 req / 60s`), calls Gemini Vision with structured JSON output, normalizes units to SI, and returns editable parameters.
  - `POST /api/tutor`: Enforces `32 KB` body limit, Zod schema validation, sliding-window rate limiting (`12 req / 60s`), **reconstructs authoritative physics state server-side**, calls Gemini with `thinkingBudget: 0`, resolves allowlisted `quantityReferences`, checks prose for explicit unit contradictions, validates optional experiment patches, and returns sanitized JSON with `Cache-Control: no-store`.

## 4. State Management & Persistence

- **Zero database, zero authentication, zero image persistence.**
- Each laboratory uses a pure React reducer (`projectileLabReducer`, `pendulumLabReducer`, `springLabReducer`) paired with `useSimulationClock`.
- Scanner-to-laboratory handoff uses validated URL query parameters (`src=scan|sample`).
- `Ask PaperPortal` keeps an isolated in-memory conversation per laboratory. Parameter snapshots intentionally exclude `elapsedTime` and `playbackStatus` so normal animation ticking never falsely marks previous answers stale, while including `activeDiscovery` so switching guided discoveries invalidates stale cards.

## 5. Visualization & Math Rendering

- **Simulation Canvases:** Responsive inline SVGs with true equal-scale mapping for Projectile Motion and dynamic schematic geometry for Pendulum and Spring-Mass.
- **Graphs:** Recharts (`LineChart`, `ScatterChart`) with click-to-seek synchronization and phase-space plots (`v` vs `x`).
- **Equations:** KaTeX rendered via `MathExpression` with `trust: false` and plain-text fallback on malformed LaTeX.

## 6. Deployment Architecture

- Compatible with Vercel Node.js Serverless Functions (`runtime = "nodejs"`, `dynamic = "force-dynamic"`).
- Required server-only environment variables: `GEMINI_API_KEY` and `GEMINI_MODEL`.
- Process-local rate limiting is best-effort per serverless instance; pair with platform-level WAF/rate limiting for high-traffic production deployments.
