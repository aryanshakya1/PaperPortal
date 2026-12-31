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

## Phase 09.1 Stabilization & Scientific Grounding

- **Scientific Quantity Registry (`src/lib/tutor/quantities.ts`)**
  - Allowlisted SI quantity definitions across Projectile, Pendulum, and Spring-Mass (`dimension`, `unit`, `precision`).
  - Resolves Gemini `quantityReferences` (`{ source: "current" | "proposed", quantity }`) deterministically from the server-reconstructed physics engines.
  - Undefined quantities (such as `dampedPeriod` for critically/overdamped systems) and invalid IDs are omitted safely.
- **Physical-Dimension Contradiction Detection**
  - Checks AI prose for explicit `<quantity> ... <number> <wrong-unit>` mismatches (e.g., range in seconds, period in metres, force in joules, energy in newtons, power in joules, frequency in seconds, gravity in m/s, damping ratio with units).
  - Never performs naive global string replacement; displays a subtle warning pointing students to the physics-engine values when a mismatch is detected.
- **Enhanced Error Diagnostics (`src/lib/tutor/errors.ts`, `src/lib/ai/ask-tutor.ts`)**
  - Distinguishes `PROVIDER_UNAVAILABLE`, `PROVIDER_TIMEOUT`, `PROVIDER_INVALID_RESPONSE`, `RESPONSE_SCHEMA_ERROR`, `EMPTY_RESPONSE`, `RATE_LIMITED`, and `CONFIGURATION_ERROR`.
  - Server-side dev logs record sanitized `upstreamStatus`, `finishReason`, `groundedCount`, and `unitContradictions` (never API keys, prompts, or raw model text).
- **Snapshot, Stale-Action & Undo Safety**
  - `activeDiscovery` is now included in the snapshot key (while `elapsedTime` and `playbackStatus` remain excluded so animation ticking does not mark answers stale).
  - Stale experiment cards disable the **Apply** button with explicit guidance.
  - **Undo** is guarded against overwriting newer manual edits made after applying an experiment.

## Verification

- **Unit & API tests (`tests/unit/tutor-*.test.ts`):** 37 tutor tests (13 new in `tutor-grounding.test.ts`), **169/169** total passing Vitest tests across **25 files**, zero TypeScript errors, zero ESLint errors/warnings, clean `next build`.
- **Phase 09.1 genuine Gemini verification (2/2 calls, 0 `/api/analyze` calls):**
  - **Pendulum** (`1440×900`): `200 OK` (`2,234 ms`, `finishReason: STOP`, `groundedCount: 4`, `unitContradictions: 0`). Cited `2.041 s`, `2.0061 s`, `1.71%`, `sin(θ) ≈ θ`, rendered 4 canonical SI pills and 2 clean KaTeX equations. (Original Phase 09 transient `502 PROVIDER_ERROR` did not reproduce; root cause remains unconfirmed as the Phase 09 log did not yet capture `upstreamStatus`.)
  - **Projectile** (`1440×900`): `200 OK` (`1,891 ms`, `finishReason: STOP`, `groundedCount: 1`, `unitContradictions: 0`). Range correctly expressed in metres (`40.775 m` → `163.1 m`). **Apply**, **Undo**, context-changed banner, and stale **Apply** button disablement after switching to Moon all verified.

## Remaining Limitations

- Contradiction detection uses explicit dimension regex rules and cannot mathematically guarantee free-form AI prose is free of all subtle conceptual errors.
- Process-local in-memory rate limiting is best-effort per serverless instance.
