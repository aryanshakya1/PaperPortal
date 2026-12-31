# Ask PaperPortal — Context-Aware AI Tutor

## Overview

**Ask PaperPortal** is a grounded, server-side Gemini physics tutor embedded across all three PaperPortal laboratories:

- Projectile Motion (`/lab/projectile`)
- Simple Pendulum (`/lab/pendulum`)
- Spring-Mass Oscillator (`/lab/spring`)

Students can ask natural-language questions about their live experiment parameters, graphs, equations, and regimes, inspect rendered KaTeX equations, and apply validated **"Try this experiment"** suggestions with deterministic physics predictions and one-click **Undo**.

## Architecture

1. **Deterministic Context Snapshots (`src/lib/tutor/context.ts`)**
   - Client sends a compact discriminated union (`ProjectileTutorSnapshot | PendulumTutorSnapshot | SpringTutorSnapshot`).
   - Parameter snapshot keys intentionally exclude `elapsedTime` and `playbackStatus` so normal animation playback does not falsely mark previous answers as stale.
   - Server **reconstructs authoritative physics state** from validated parameters using the repository's pure engines (`calculateProjectileSummary`, `generatePendulumTrajectory`, `calculateSpringPredictions`). Client telemetry is never trusted as authoritative.

2. **Schema & Safety (`src/lib/tutor/schemas.ts`, `src/lib/tutor/prompt.ts`)**
   - Request payload capped at `32 KB`, question `1–1500` chars, history max `6` messages (`5000` aggregate chars).
   - Gemini structured JSON output returns `{ answer, equations[0..3], experiment|null, followUpQuestions[0..3] }`.
   - Prompt enforces SI units, idealization disclosure, plain text (no raw HTML), and untrusted-input boundaries.
   - `MathExpression` renders equations via KaTeX with `trust: false` and safe plain-text fallback.

3. **Validated Experiment Actions (`src/lib/tutor/experiment-actions.ts`)**
   - AI suggestions are validated strictly against `PROJECTILE_BOUNDS`, `PENDULUM_BOUNDS`, and `SPRING_BOUNDS`.
   - Invalid, out-of-range, or no-op proposals are discarded silently.
   - Before/after prediction deltas (range, flight time, period, small-angle error, damping regime, initial energy) are calculated deterministically by the physics engines.
   - Supports **Apply**, **Undo**, and stale-action warnings when parameters changed since the suggestion was generated.

4. **Server Route (`src/app/api/tutor/route.ts`, `src/lib/ai/ask-tutor.ts`)**
   - Node.js runtime, `Cache-Control: no-store`, `maxDuration = 35`.
   - Reuses `GEMINI_API_KEY` and `GEMINI_MODEL` via `getGeminiConfig()` / `getGeminiClient()`.
   - Uses `thinkingConfig: { thinkingBudget: 0 }`, `temperature: 0.2`, `providerTimeoutMs: 22_000`, and `retryOptions: { attempts: 1 }`.
   - In-memory per-client rate limiting (12 requests / 60s) and sanitized error mapping (`src/lib/tutor/errors.ts`).

5. **Responsive UI (`src/hooks/useTutor.ts`, `src/components/tutor/`)**
   - Right-side drawer on desktop/tablet; bottom sheet (`86dvh`) with safe-area padding on mobile.
   - Per-lab isolated in-memory history; zero API calls on page load, panel open, or parameter changes.
   - Local zero-API smart suggestions (`src/lib/tutor/suggestions.ts`) tailored to active workspace and damping/angle regime.
   - Supports `Enter` to send, `Shift+Enter` newline, IME composition safety, `Stop` abort, `Retry`, `Clear`, and `Escape` to close.

## Verification

- **Unit & API tests (`tests/unit/tutor-*.test.ts`):** 24 new tests covering context construction, snapshot stability, stationary/edge regimes, action validation, stale detection, Zod schemas, error sanitization, `POST /api/tutor` responses, and rate limiting.
- **Total baseline:** 156/156 passing Vitest tests across 24 files, zero TypeScript errors, zero ESLint errors/warnings, clean `next build`.
- **Live browser QA (3 genuine Gemini calls, 1 per lab):**
  - Projectile (`1440×900`): `200 OK` (`2.25s`), grounded answer, 2 KaTeX equations (`0` errors), `"Double Initial Velocity"` card **Apply** & **Undo** verified (`20→40 m/s`, range `40.77→163.10 m`, energy `200→800 J`).
  - Pendulum (`1440×900`): transient upstream `502 PROVIDER_ERROR` (`1.53s`), verified friendly error alert + Retry UI without crash or loop.
  - Spring-Mass (`390×844` mobile): `200 OK` (`2.25s`), grounded answer, 2 KaTeX equations (`0` errors), `"Add Viscous Damping"` card, zero horizontal overflow, **Clear** & **Close** verified.
