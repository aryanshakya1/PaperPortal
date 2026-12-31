# PaperPortal — Project Overview

## One-Line Description

PaperPortal turns handwritten physics sketches into interactive, mathematically grounded simulations with a context-aware AI tutor.

## Short Description

PaperPortal bridges the gap between static textbook diagrams on paper and interactive scientific understanding. Students upload or photograph a handwritten physics sketch, let Google Gemini recognize the experiment and extract its written measurements, review and edit the normalized SI values, and launch a deterministic simulation with live telemetry, graphs, KaTeX equations, planetary/damping comparisons, and guided discoveries. An embedded tutor—**Ask PaperPortal**—answers questions grounded in the live physics state and proposes validated, reversible experiments with one-click **Apply** and **Undo**.

## Full Project Overview

In introductory physics, students draw diagrams on paper—a projectile launched at an angle, a swinging pendulum, a mass on a damped spring—and then struggle to connect static symbols to dynamic motion. PaperPortal closes that loop in a single web workspace following the journey: **Draw → Scan → Review → Simulate → Explore → Ask → Understand**.

Unlike generative demos that ask an LLM to guess numbers, PaperPortal enforces a strict separation of responsibilities. **Google Gemini** handles multimodal sketch interpretation and natural-language tutoring. **Pure TypeScript physics engines** own every calculation: general quadratic projectile kinematics, RK4-integrated nonlinear pendulum motion with AGM elliptic periods, and exact analytical spring-mass-damper solutions across all four damping regimes.

Every recognized measurement is normalized to SI units and presented for student review before opening a laboratory. Inside each lab, students can drag vectors/bobs/blocks directly, scrub timelines, compare planetary gravities or damping regimes synchronously, inspect synchronized Recharts graphs (including spring phase-space portraits), read live KaTeX equations, and explore guided discoveries.

## Problem Statement

- Handwritten diagrams and static textbook equations hide how changing one variable reshapes an entire trajectory or oscillation.
- Transferring handwritten values into separate graphing or simulation tools introduces friction and unit-conversion mistakes.
- Generic chatbots frequently give textbook answers disconnected from a student's actual experiment—or worse, fabricate inconsistent numerical results.

## Proposed Solution & Target Users

PaperPortal provides a cohesive, browser-based physics workbench designed for:
- High school and introductory university physics students.
- Educators demonstrating cause-and-effect relationships in class.
- Independent learners checking intuition with real equations.

## Innovation & Differentiation

- **Editable AI recognition:** Original handwritten units are preserved alongside deterministic SI conversions, so students always review and correct values before simulating.
- **Deterministic scientific grounding:** `Ask PaperPortal` reconstructs experiment state server-side from validated parameters, resolves allowlisted quantity references to canonical SI pills, and flags explicit physical-dimension contradictions in prose.
- **Reversible AI-suggested experiments:** Suggested parameter changes display engine-computed before/after predictions, require explicit **Apply**, disable themselves if parameters become stale, and protect newer manual edits during **Undo**.

## Key Technical Challenges & Accomplishments

- **Unit & handwriting ambiguity:** Separated extraction from SI normalization and explicitly surfaced missing/uncertain values.
- **Nonlinear & near-critical physics:** Implemented fixed-step RK4 + AGM elliptic integrals for large-angle pendulums and exact closed-form damped oscillator solutions with stable near-critical continuity.
- **Preventing AI unit contradictions:** Built a typed scientific quantity registry (`src/lib/tutor/quantities.ts`) plus regex dimension checking after observing a prose unit slip (`"163.1 seconds"` for range) during early testing.
- **Async conversation safety:** Immutable snapshots exclude normal animation ticking while capturing active discovery changes; epoch guards protect against late, cancelled, or cleared responses.
- **Responsive scientific visualization:** Dynamic SVG layouts and compressed spring damper geometry prevent clipping across `360px` mobile to `1440px` desktop viewports.
- **Verification:** `169/169` automated Vitest tests across `25` files, zero TypeScript errors, zero ESLint warnings, clean Next.js 16 Turbopack production build.

## What We Learned

- Pairing probabilistic multimodal AI with deterministic mathematical engines produces far more trustworthy educational software than asking an LLM to compute physics directly.
- Structured schemas, explicit unit registries, and user-controlled **Apply/Undo** turn AI from a passive chat box into an interactive scientific partner.

## Future Directions

- Additional mechanics models (inclined planes, collisions, rotational motion, free-body diagrams).
- Local saved experiment libraries and shareable configuration links.
- Distributed rate limiting (e.g., Upstash/Redis) for high-traffic production use.
- Cross-browser (Firefox/WebKit), physical mobile, and Lighthouse audits.
