# Spring-Mass Laboratory — Technical Documentation

## Overview
PaperPortal's Spring-Mass Laboratory (`/lab/spring`) provides an exact closed-form analytical simulation of a horizontal 1D linear spring-mass-damper oscillator with simultaneous damping regime comparison, synchronized Recharts graphs, phase-space portrait (`v` vs `x`), energy dissipation accounting, live KaTeX equations, 6 guided discoveries, and Gemini diagram recognition.

## Physical Model & Assumptions
$$m\frac{d^2x}{dt^2} + c\frac{dx}{dt} + kx = 0$$

- Fixed left wall, massless ideal Hooke's-law spring (`k > 0`), movable mass (`m > 0`), horizontal frictionless surface, optional parallel viscous damper (`c >= 0`).
- Sign convention: `x = 0` at equilibrium; positive `x` extends right, negative `x` compresses left.
- Vertical weight and normal force balance and do not affect horizontal oscillation frequency.
- Forces: `F_s = -kx`, `F_d = -cv`, `F_net = F_s + F_d`, `a = F_net / m`.

## Analytical Solutions & Near-Critical Continuity
- Natural angular frequency: `ω₀ = √(k / m)`, period `T₀ = 2π / ω₀`, frequency `f₀ = 1 / T₀`.
- Critical damping coefficient: `c_c = 2√(mk)`, decay coefficient `β = c / (2m)`, damping ratio `ζ = c / c_c`.
- **Undamped** (`c = 0`): sinusoidal motion, constant mechanical energy.
- **Underdamped** (`0 < ζ < 1 - 1e-5`): exponentially decaying oscillation at `ω_d = ω₀√(1 - ζ²)`.
- **Critically damped** (`|ζ - 1| <= 1e-5`): repeated-root solution `[x₀ + (v₀ + βx₀)t]e^{-βt}` (no oscillation period).
- **Overdamped** (`ζ > 1 + 1e-5`): two real negative roots using cancellation-free slow root `r₁ = -ω₀² / (β + √(β² - ω₀²))`.

## Energy Accounting & Phase Space
- `KE = ½mv²`, `PE = ½kx²`, `E_mech = KE + PE`, `E_diss = E₀ - E_mech`, `P_diss = cv²`.
- Undamped mechanical energy conservation verified below `1e-8` relative error across 100 full periods.
- Damped dissipation verified against an independent trapezoidal integral of `cv²`.
- Phase space (`v` vs `x`): closed ellipse for undamped motion (`x² + v²/ω₀² = A²`), inward spiral toward `(0, 0)` under damping.

## Validation Ranges
| Parameter | Full Supported Range | Slider Range | Default |
| --- | --- | --- | --- |
| Mass (`m`) | `0.05–50 kg` | `0.1–10 kg` | `1.00 kg` |
| Spring constant (`k`) | `0.1–500 N/m` | `1–100 N/m` | `20.00 N/m` |
| Initial displacement (`x₀`) | `-1.0 to +1.0 m` | `-0.5 to +0.5 m` | `+0.20 m` |
| Initial velocity (`v₀`) | `-5 to +5 m/s` | `-2 to +2 m/s` | `0.00 m/s` |
| Damping coefficient (`c`) | `0–1600 N·s/m` | `0–40 N·s/m` | `0.00 N·s/m` |

## URL Handoff Convention
`/lab/spring?m=1&k=20&x=0.2&v=0&c=0&src=scan`
`/lab/spring?m=0.5&k=20&x=0.2&v=0&c=0&src=sample`

## Gemini Recognition
- Supports `spring_mass` classification via `/api/analyze` (same security, timeouts, and rate limiting).
- Deterministic unit conversions: `g → kg`, `cm`/`mm`/`km → m`, `N/cm`/`kN/m → N/m`, `N·s/m`/`kg/s`.
- Sample diagrams: `public/samples/spring-shm.png` and `public/samples/spring-damped.png`.
