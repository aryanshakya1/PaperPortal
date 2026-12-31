# Simple Pendulum Laboratory — Technical Documentation

## Overview
PaperPortal's Simple Pendulum Laboratory (`/lab/pendulum`) provides a deterministic, nonlinear interactive simulation paired with planetary gravity comparisons, synchronized Recharts graphs, live KaTeX equations, guided discoveries, and Gemini-powered diagram recognition.

## Physical Model & Assumptions
- Point-mass bob on a massless, inextensible string attached to a fixed pivot.
- Motion constrained to a vertical plane with zero air resistance, zero pivot friction, and no driving force.
- Constant gravitational acceleration (`g > 0`).
- Sign convention: `θ = 0°` points straight downward; positive `θ` swings right, negative `θ` swings left.
- SVG mapping (`+y` downward): `x = pivotX + Lpx sin(θ)`, `y = pivotY + Lpx cos(θ)`.
- Release angles are restricted to `-90°` through `+90°` to preserve the taut-string model.

## Governing Equation & Numerical Integration
$$\frac{d^2\theta}{dt^2} = -\frac{g}{L}\sin(\theta)$$

- Integrated using **fixed-step 4th-order Runge-Kutta (RK4)** completely independent of `requestAnimationFrame` delta timing.
- Internal timestep: `Δt = min(0.004 s, T_small / 400)`.
- Arbitrary-time playback and scrubbing use **C¹ cubic Hermite interpolation** over the precomputed RK4 samples.
- **Measured maximum relative mechanical energy drift (no renormalization):**
  - Default 20 full periods (`L = 1 m, θ₀ = 30°, m = 1 kg, g = 9.81 m/s²`): **`5.049e-8%`**
  - High amplitude 10 full periods (`θ₀ = 85°`): **`2.636e-8%`**
  - Extreme `g/L = 1000`, 5 full periods (`L = 0.1 m, g = 100 m/s²`): **`4.312e-8%`**

## Responsive Schematic Geometry & Force Vectors
- Implemented in `src/lib/visualization/pendulum-geometry.ts` (`computePendulumLayout()` and `placePendulumAnnotations()`).
- Uses logarithmic schematic length mapping across `0.1–10 m` so `L = 1 m` fills mobile (`360–390 px`) and desktop canvases generously while remaining strictly monotonic and clipping-free through `±90°`.
- Collision-aware annotation placement separates the angular displacement (`θ`) and string-length (`L`) labels across all angles and viewports; redundant length labels hide cleanly on genuinely crowded mobile widths.
- Pointer-to-SVG drag conversion uses `getScreenCTM().inverse()` with a minimum `48×48 CSS px` touch hit target.
- Scientific vector definitions (compact SVG labels with explicit legend):
  - `W = mg` (weight, downward)
  - `T = m(g cos θ + Lω²)` (string tension, toward pivot; hidden when `|T| < 1e-4 N`)
  - `Fₜ = −mg sin θ` (tangential component of weight — not an additional independent force)
  - `v = Lω` (tangential velocity)
- Small-angle legend explicitly reports **period error**: `|T_nonlin − T_small| / T_nonlin × 100%`.

## Exact Nonlinear Period vs Small-Angle Approximation
- Complete elliptic integral of the first kind via arithmetic-geometric mean (AGM):
  $$K(k) = \frac{\pi}{2 \cdot \operatorname{AGM}(1, \sqrt{1 - k^2})}, \quad k = \sin\!\left(\frac{|\theta_0|}{2}\right)$$
- Exact nonlinear period: `T_nonlin = 4 √(L / g) K(k)`
- Small-angle limiting period: `T_small = 2π √(L / g)`
- Relative approximation error: `|T_nonlin - T_small| / T_nonlin × 100%`

## Validation Ranges
| Parameter | Full Supported Range | Slider Range | Default |
| --- | --- | --- | --- |
| String length (`L`) | `0.1–10 m` | `0.1–5 m` | `1.00 m` |
| Release angle (`θ₀`) | `-90° to +90°` | `-90° to +90°` | `30°` |
| Bob mass (`m`) | `0.01–100 kg` | `0.01–10 kg` | `1.00 kg` |
| Gravity (`g`) | `0.1–100 m/s²` | `0.1–30 m/s²` | `9.81 m/s²` |

## URL Handoff Convention
`/lab/pendulum?length=1&angle=30&m=0.5&g=9.81&src=scan`
`/lab/pendulum?length=1&angle=30&m=0.5&g=9.81&src=sample`

Only validated numeric parameters and non-sensitive source attribution are transferred. Invalid URLs safely fall back to defaults.

## Gemini Recognition
- Supports `simple_pendulum` classification via the existing `/api/analyze` route (same timeouts, rate limiting, and privacy guarantees).
- Deterministic unit conversions: `cm`/`mm`/`km` → `m`, `g` → `kg`, `rad` → `°`.
- Missing parameters fall back to clearly labeled `Suggested` defaults (`L = 1 m`, `θ₀ = 30°`, `m = 1 kg`, `g = 9.81 m/s²`).
- Bundled sample sketches: `public/samples/simple-pendulum.png` and `public/samples/long-pendulum.png`.
