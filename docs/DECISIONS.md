# PaperPortal — Architectural Decisions

## 1. Next.js (App Router) on Vercel
- **Context:** Need a fast, modern full-stack React framework supporting both SSR/RSC and server-side API routes for future Gemini integration.
- **Decision:** Use Next.js App Router without static export.
- **Consequence:** Keeps frontend and future AI server routes in one deployable repo with zero separate backend service.

## 2. TypeScript Strict Mode
- **Context:** Physics calculations and structured AI payloads benefit from compile-time guarantees.
- **Decision:** Enable `"strict": true` in `tsconfig.json` and avoid `any`.
- **Consequence:** Catches parameter mismatches and null/undefined bugs early during a fast hackathon build.

## 3. Responsive SVG for the Homepage Simulation Preview
- **Context:** Need crisp vector rendering, high DPI sharpness, accessibility, and clean coordinate mapping across 360px–1920px viewports.
- **Decision:** Implement the Phase 01 projectile preview using responsive inline SVG with `viewBox` and deterministic coordinate projection.
- **Consequence:** Zero blur at any zoom level, straightforward layering of grid/trail/predicted path/angle arc, and accessible ARIA labeling. Can be paired with Canvas in later phases if particle density demands it.

## 4. Deterministic Physics Separate from UI
- **Context:** Educational credibility requires exact, reproducible numbers.
- **Decision:** Keep all mathematical formulas in pure TypeScript modules under `src/lib/physics/` and never let an AI model compute trajectories.
- **Consequence:** Values are testable, instantaneous, and guaranteed physically consistent for the chosen model.

## 5. AI Reserved for Interpretation and Explanation
- **Context:** Multimodal LLMs excel at reading messy sketches and explaining concepts in plain language, but are unreliable numerical integrators.
- **Decision:** Use Gemini (in Phases 05 and 09) exclusively to parse diagrams into validated parameters and to power the contextual tutor.
- **Consequence:** Combines AI accessibility with deterministic scientific accuracy.

## 6. Local-First Persistence, No Auth or Database in MVP
- **Context:** Strict 24-hour Hackmas 2026 deadline.
- **Decision:** Omit authentication, databases, and payments. Persist saved experiments locally (Phase 10).
- **Consequence:** Eliminates setup overhead and lets judges try the product immediately with zero sign-up friction.

## 7. System-Resilient Font Loading
- **Context:** External font fetches can fail in restricted or offline build environments.
- **Decision:** Define `--font-display`, `--font-sans`, and `--font-mono` with high-quality system fallback stacks and avoid fragile hard dependencies on remote font downloads.
- **Consequence:** Reliable production builds in any network environment while rendering cleanly in modern browsers.

## 8. Layer Separation: Computation, Visualization, UI, and AI
- **Context:** As PaperPortal grows from a homepage preview into a full lab with AI recognition and tutoring, formulas must never drift between views.
- **Decision:** Strictly separate pure SI physics computation (`src/lib/physics/`), framework-agnostic coordinate scaling (`src/lib/visualization/`), React UI rendering (`src/components/`), and future server-side AI interpretation (`src/app/api/`).
- **Consequence:** Every simulation view, graph, comparison, and export shares one tested source of truth, verified via Vitest in Node without DOM dependencies.

## 9. True-Scale (1:1) Coordinate Mapping
- **Context:** Independent horizontal/vertical scaling distorts launch angles visually, and inflated axis floors squash low-velocity trajectories.
- **Decision:** Use a single shared `pixelsPerMetre` scale factor with proportional headroom and nice tick steps (`1, 2, 2.5, 5, 10 × 10^n`).
- **Consequence:** A 45° launch renders at a true 45° tangent, and small trajectories (e.g., 5 m/s) remain legible with decimal ticks.
