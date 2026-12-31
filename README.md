<p align="center">
  <img src="docs/assets/branding/paperportal-banner.svg" alt="PaperPortal — Turn handwritten physics sketches into interactive simulations" width="100%">
</p>

# PaperPortal

**Turn handwritten physics sketches into interactive simulations.**

PaperPortal connects paper physics diagrams to deterministic, mathematically grounded simulations. Upload a sketch, review the detected measurements and SI conversions, explore motion with live graphs and KaTeX equations, and ask **Ask PaperPortal**—a context-aware AI tutor backed by the exact same physics engines.

![Next.js 16](https://img.shields.io/badge/Next.js-16.5.3-0F172A?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19.3.1-0284C7?logo=react&logoColor=white)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6.0.3-2563EB?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4.3.5-0EA5E9?logo=tailwindcss&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Gemini-%40google%2Fgenai-4F46E5)
![Vitest](https://img.shields.io/badge/Vitest-169%20tests%20passing-16A34A?logo=vitest&logoColor=white)

**[Architecture](docs/ARCHITECTURE.md)** · **[AI Integration](docs/AI_INTEGRATION.md)** · **[Physics Models](docs/PHYSICS.md)** · **[Project Overview](docs/PROJECT_OVERVIEW.md)** · **[Getting Started](#getting-started)**

---

## The Problem

- Static textbook diagrams and paper sketches make it hard to visualize how changing one parameter reshapes a trajectory or oscillation.
- Manually transferring measurements into separate calculators or graphing tools introduces friction and unit-conversion mistakes.
- Generic AI chatbots often give textbook answers detached from a student's actual experiment—or fabricate inconsistent numerical values.

## The Solution

![PaperPortal Sketch-to-Simulation Workflow](docs/assets/diagrams/sketch-to-simulation.svg)

1. **Draw** a supported experiment on paper (projectile motion, simple pendulum, or spring-mass oscillator).
2. **Scan** or upload a photo, paste from clipboard, capture via camera, or choose one of 7 built-in notebook-style samples.
3. **Review** Gemini-extracted parameters alongside original units and deterministic SI conversions—nothing is silently invented.
4. **Simulate & Explore** with true-scale/schematic SVG canvases, timeline scrubbing, live telemetry, energy accounting, synchronized graphs, KaTeX equations, planetary/damping comparisons, and guided discoveries.
5. **Ask PaperPortal** questions grounded in the live simulation state and test validated experiment suggestions with one-click **Apply** and **Undo**.

---

## Product Preview

<p align="center">
  <img src="docs/assets/screenshots/homepage.png" alt="PaperPortal landing page with interactive projectile preview" width="88%">
</p>

## Interactive Laboratories

| Laboratory | Route | Physics Engine | Key Interactive Features |
| --- | --- | --- | --- |
| **Projectile Motion** | `/lab/projectile` | General quadratic analytical kinematics (supports initial height $h_0 > 0$) | Draggable launch vector, Earth/Moon/Mars/Jupiter/Custom gravity, Compare Worlds, Recharts graphs, KaTeX equations |
| **Simple Pendulum** | `/lab/pendulum` | Fixed-step **RK4** + cubic Hermite interpolation + exact **AGM** elliptic period | Draggable bob, tension/weight/restoring force vectors, small-angle overlay, planetary comparison, 5 discoveries |
| **Spring-Mass** | `/lab/spring` | Exact closed-form analytical damped ODE (all 4 regimes) | Drag-to-stretch/compress, parallel viscous damper, 2×2 Compare Damping, phase-space portrait (`v` vs `x`), energy dissipation, 6 discoveries |

### Projectile Motion

Explore launch speed, angle, initial height, mass, and surface gravity. *Try asking: "What happens to the range when launch speed doubles?"*

<p align="center">
  <img src="docs/assets/screenshots/projectile-lab.png" alt="Projectile Motion Laboratory showing an elevated trajectory on Earth" width="88%">
</p>

### Simple Pendulum

Compare nonlinear oscillation against the small-angle approximation ($\sin\theta \approx \theta$), inspect tension and restoring force, and test length and gravity scaling. *Try asking: "Why does a longer pendulum swing more slowly?"*

<p align="center">
  <img src="docs/assets/screenshots/pendulum-lab.png" alt="Simple Pendulum Laboratory showing 30-degree release angle and nonlinear period telemetry" width="88%">
</p>

### Mobile-First Responsive Experience

All three laboratories, the sketch scanner, and **Ask PaperPortal** adapt cleanly from `360px` phones to `1440px+` desktops with zero horizontal overflow.

<p align="center">
  <img src="docs/assets/screenshots/mobile-scanner.png" alt="Mobile Sketch Scanner interface at 390px width" width="38%">
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/screenshots/mobile-spring-lab.png" alt="Mobile Spring-Mass Laboratory at 390px width with compact Tutor button" width="38%">
</p>

---

## AI-Powered Capabilities

PaperPortal runs two distinct **Google Gemini** workflows exclusively on the server via `@google/genai`:

- **Sketch Recognition (`POST /api/analyze`):** Validates uploaded JPEGs (`<= 2 MB`, magic-byte check, `5 req / 60s` rate limit), extracts structured experiment type and written measurements, converts units deterministically to SI, and opens an editable review screen before launching a lab.
- **Ask PaperPortal (`POST /api/tutor`):** Sends a compact lab snapshot (`<= 32 KB`, `12 req / 60s` rate limit), **reconstructs authoritative physics state server-side**, resolves allowlisted `quantityReferences` into canonical SI pills, checks prose for explicit physical-dimension contradictions, and returns validated experiment cards with deterministic before/after predictions, **Apply**, **Undo**, and stale-action protection.

<p align="center">
  <img src="docs/assets/screenshots/ai-tutor-projectile.png" alt="Ask PaperPortal drawer showing a genuine Gemini response on Projectile Motion with grounded SI pill, KaTeX equation, Double Initial Velocity card, and disabled stale Apply button" width="76%">
</p>

*Screenshot shows a genuine Phase 09.1 Gemini response (`v₀ = 20 m/s`, `θ = 45°`, Earth) after switching gravity to Moon, illustrating the amber context-changed banner and disabled stale **Apply** button.*

---

## Scientific Grounding

Gemini interprets sketches and explains physics; **deterministic TypeScript engines own every number.**

| Experiment | Reference Configuration | Verified Output |
| --- | --- | --- |
| Projectile Motion | $v_0 = 20\text{ m/s},\ \theta = 45^\circ,\ h_0 = 0,\ g = 9.81\text{ m/s}^2$ | Range `40.77 m` · Max height `10.19 m` · Flight time `2.88 s` |
| Simple Pendulum | $L = 1\text{ m},\ \theta_0 = 30^\circ,\ g = 9.81\text{ m/s}^2$ | Nonlinear period `2.041 s` · Small-angle `2.006 s` · Error `1.71%` |
| Spring-Mass (SHM) | $m = 1\text{ kg},\ k = 20\text{ N/m},\ x_0 = 0.2\text{ m},\ c = 0$ | $\omega_0 = 4.472\text{ rad/s}$ · $T_0 = 1.405\text{ s}$ · $E_0 = 0.400\text{ J}$ · $c_c = 8.944\text{ N·s/m}$ |

AI explanations may still contain mistakes; the tutor composer surfaces a clear transparency notice and links values directly to engine outputs. See [docs/PHYSICS.md](docs/PHYSICS.md) for equations, derivations, and tolerances.

---

## Technology Stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Framework | **Next.js 16.5.3** (App Router, Turbopack) | Pages, SSR/RSC shell, Node.js API route handlers |
| UI & Language | **React 19.3.1** · **TypeScript 6.0.3** (strict) | Interactive laboratories and type-safe physics engines |
| Styling & Icons | **Tailwind CSS 4.3.5** · **Lucide React** · **Motion** | Design tokens, responsive UI, restrained microinteractions |
| Visualization | Inline **SVG** · **Recharts 3.11.3** | True-scale/schematic canvases, time-series & phase-space charts |
| Math Rendering | **KaTeX 0.19.6** (`trust: false`) | Safe equation rendering with plain-text fallback |
| AI Integration | **Google Gemini** (`@google/genai` `3.12.0`) | Server-side sketch vision recognition & grounded tutoring |
| Validation | **Zod 4.6.7** | Strict API request, response, and recognition schemas |
| Testing | **Vitest 5.1.2** | Physics invariants, grounding, validation, and API tests |

---

## Getting Started

**Prerequisites:** Node.js `v20+` (verified on `v24.14.0`) and npm (`10.8.3`).

```bash
git clone https://github.com/aryanshakya1/PaperPortal.git
cd PaperPortal
npm ci
```

Copy `.env.example` to `.env.local` and configure Gemini credentials for `/api/analyze` and `/api/tutor` *(all three interactive labs and built-in sample flows work locally without API keys)*:

```bash
# macOS / Linux
cp .env.example .env.local
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

| Variable | Required for AI | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Server-only Google Gemini API key (never use `NEXT_PUBLIC_`). |
| `GEMINI_MODEL` | Yes | Model identifier (e.g., `gemini-2.5-flash`). |

Start the development server at `http://localhost:3000`:

```bash
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start local Next.js development server |
| `npm run test` | Run Vitest suite (`169` tests across `25` files as of Phase 10.1) |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint (`eslint-config-next`) |
| `npm run build` | Build production bundle (Turbopack) |
| `npm run start` | Serve production build locally |

---

## Repository Structure

```text
src/
  app/                # Routes: /, /scan, /lab/{projectile,pendulum,spring}, /api/{analyze,tutor}, not-found
  components/         # landing, scanner, lab (+ pendulum/spring/graphs/equations/compare/discoveries), tutor, ui
  hooks/              # useCamera, useImageProcessor, useSimulationClock, useTutor
  lib/
    physics/          # Pure SI-unit engines (projectile, pendulum RK4+AGM, spring analytical ODE)
    ai/               # Server-only Gemini client & handlers (analyze-diagram, ask-tutor)
    tutor/            # Context snapshots, quantity registry, contradiction checks, experiment actions
    recognition/      # Zod schemas, SI unit conversion, URL lab handoff
    visualization/    # True-scale coordinates, pendulum & spring SVG geometry
    discovery/        # Guided discovery presets across all 3 labs
tests/unit/           # 25 Vitest test files (169 passing tests)
public/samples/       # 7 original notebook-style sample sketch PNGs
docs/                 # Architecture, AI integration, physics specs, QA record & SVG/PNG assets
```

---

## Testing & Verification

- **Automated suite (`npm run test`):** `169/169` passing tests across `25` files covering projectile/pendulum/spring physics invariants, unit normalization, Zod schemas, quantity grounding, contradiction detection, stale-action rejection, and API error/rate-limit handling.
- **Local production build:** Verified on `next start` with zero console/hydration errors and zero horizontal overflow across `360px`–`1440px` viewports.
- **AI verification status:** Genuine Gemini recognition and tutoring have been verified across all three labs in earlier phases; Phase 10.1 and Phase 11 checks ran with zero additional Gemini calls. Remote Vercel preview/production checks remain pending. See [docs/RELEASE_QA.md](docs/RELEASE_QA.md).

---

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System layers, routes, state management, and deployment boundaries
- [docs/AI_INTEGRATION.md](docs/AI_INTEGRATION.md) — Gemini recognition/tutor pipelines, schemas, and safety boundaries
- [docs/PHYSICS.md](docs/PHYSICS.md) — Equations, numerical methods, assumptions, and reference benchmarks ([PENDULUM.md](docs/PENDULUM.md), [SPRING.md](docs/SPRING.md))
- [docs/TUTOR.md](docs/TUTOR.md) — `Ask PaperPortal` grounding, diagnostics, and lifecycle details
- [docs/PROJECT_OVERVIEW.md](docs/PROJECT_OVERVIEW.md) — Concise project overview, challenges, and future work
- [docs/RELEASE_QA.md](docs/RELEASE_QA.md) — Local production build verification record
- [docs/ROADMAP.md](docs/ROADMAP.md) — Completed phases and planned future directions

---

## Limitations & Future Work

- **Idealized models:** Neglects air drag/wind (projectile & pendulum) and dry friction (spring-mass).
- **AI variability:** Handwriting legibility affects recognition accuracy; regex dimension checks catch explicit unit mismatches but cannot guarantee free-form prose is error-free.
- **Rate limiting:** Uses an instance-local sliding window; pair with hosting-level WAF/rate limiting for high-traffic production use.
- **Planned future ideas:** Inclined planes, collisions, free-body diagrams, saved experiment libraries, shareable links, and cross-browser/Lighthouse audits. See [docs/ROADMAP.md](docs/ROADMAP.md).

*No license file is currently committed in this repository; all rights remain with the repository owner unless a license is added later.*
