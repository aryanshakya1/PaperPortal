# PaperPortal

**From paper to possibility.**

PaperPortal is an AI-powered interactive physics laboratory built for **Hackmas 2026** that will transform handwritten scientific diagrams and textbook illustrations into working, mathematically grounded simulations.

## Current Status

**Phase 02 — Deterministic Physics Engine and Scientific Verification** is complete.
- The landing page, scientific design system, custom PaperPortal logo/favicon, responsive navigation, experiment gallery, how-it-works overview, and an interactive **Projectile Motion preview** are implemented.
- A shared, pure TypeScript projectile physics engine (`src/lib/physics/`), true-scale coordinate utilities (`src/lib/visualization/coordinates.ts`), and automated Vitest scientific unit tests (`tests/unit/`) now power the preview.
- No backend, database, authentication, or Gemini API integration is active in this phase.
- The application runs locally without any environment variables or API keys.

## Technology Stack

- **Framework:** Next.js (App Router, React Server Components by default)
- **Language:** TypeScript (strict mode)
- **Styling:** Tailwind CSS v4 with CSS design tokens
- **Icons:** Lucide React
- **Animation:** Motion for React (respects `prefers-reduced-motion`)
- **Utilities:** `clsx`, `tailwind-merge`
- **Linting:** ESLint (`eslint-config-next`)

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint checks |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run test` | Run automated scientific unit tests (Vitest) |
| `npm run test:watch` | Run Vitest in watch mode |

## Current Features (Phase 01)

- Custom SVG brand mark (`PaperPortal`) and favicon (`src/app/icon.svg`).
- Responsive navigation header with keyboard-accessible mobile drawer (Escape to close).
- Interactive SVG projectile motion preview on the homepage:
  - Angle (`10°–80°`) and initial velocity (`5–35 m/s`) sliders.
  - Launch and reset/replay controls using elapsed-time `requestAnimationFrame`.
  - Live calculated range, maximum height, and flight time.
  - Synchronized predicted parabolic trajectory, motion trail, angle arc, and auto-fitted scale.
  - Reduced-motion support.
- Experiment library preview with custom scientific SVG illustrations for Projectile Motion (preview live), Simple Pendulum (upcoming), and Spring-Mass System (upcoming).
- Three-step How It Works workflow (Capture, Recognize, Explore) clearly indicating upcoming features.
- About section and minimal footer.

## Planned Features (Future Phases)

- Full deterministic physics engines with automated tests (Projectile Motion, Simple Pendulum, Spring-Mass System).
- Dedicated interactive laboratory workspace with planet-specific gravity, graphs, and equation rendering.
- Camera capture and image upload scanner.
- Gemini multimodal diagram recognition via Next.js server routes.
- Context-aware AI physics tutor.
- Experiment comparison, local persistence, and shareable configurations.

## Scientific Assumptions (Phase 01 Preview)

The homepage projectile preview uses an idealized 2D kinematic model:
- Point-mass projectile launched from height `y₀ = 0 m`.
- Uniform downward gravitational acceleration `g = 9.81 m/s²`.
- No air resistance, drag, wind, or spin.
- Equations: `x(t) = v·cos(θ)·t`, `y(t) = v·sin(θ)·t - 0.5·g·t²`, `T = 2·v·sin(θ)/g`, `R = v²·sin(2θ)/g`, `H = v²·sin²(θ)/(2g)`.
