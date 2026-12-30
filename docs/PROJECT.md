# PaperPortal — Product Overview

## Problem Statement

Physics diagrams on paper and in textbooks are static. Students often struggle to connect a drawn arc, angle, or velocity vector to how a physical system actually evolves over time when variables change.

## Proposed Solution

PaperPortal is an interactive physics laboratory that bridges static diagrams and live exploration. Students will upload or capture a handwritten diagram, let a multimodal AI model identify the supported experiment and extract parameters, confirm those values, and explore a deterministic, mathematically grounded simulation.

## Target Users

- High school and undergraduate physics students
- Educators and teaching assistants demonstrating mechanics concepts
- Independent learners exploring kinematics and harmonic motion

## Core User Journey (Target Product)

1. **Capture:** Upload a photo or capture a handwritten diagram with a camera.
2. **Recognize:** A server-side multimodal model identifies the experiment type and extracts candidate physical parameters for user confirmation.
3. **Simulate:** A deterministic TypeScript physics engine renders the interactive system with live measurements, graphs, and equations.
4. **Explore:** Adjust parameters, compare environments (e.g., gravity presets), and ask a context-aware AI tutor for explanations.

## Product Goals

- Feel like a precision digital science notebook rather than a generic marketing site.
- Keep scientific calculations strictly deterministic and verifiable.
- Maintain accessible, responsive layouts from 360px mobile to 1920px desktop.
- Deliver a credible, working MVP within the 24-hour Hackmas 2026 deadline.

## Planned Experiments

1. **Projectile Motion** (Preview live on homepage; full lab in Phases 02–03)
   - Kinematics, launch angle, initial velocity, gravity, and vectors.
2. **Simple Pendulum** (Planned — Phase 07)
   - Periodic motion, string length, initial angle, gravity, and energy.
3. **Spring-Mass System** (Planned — Phase 08, time permitting)
   - Hooke's law, spring constant, mass, displacement, and harmonic motion.

## Scope Boundaries

- No database or user authentication in the initial MVP.
- No payment features.
- No third-party analytics or fabricated metrics.
- AI is strictly for interpretation (diagram recognition) and explanation (tutoring), never for calculating trajectories.

## Current Phase

**Phase 01 — Foundation, Design System, and Landing Page.**
Only the foundation, design system, documentation, and interactive homepage projectile preview are authorized in this phase.
