# PaperPortal — Projectile Motion Physics Model

This document specifies the deterministic mathematical model implemented in `src/lib/physics/` and the reusable true-scale coordinate utilities in `src/lib/visualization/coordinates.ts`.

## 1. Scientific Assumptions

- Constant uniform gravitational acceleration directed downward.
- Flat horizontal ground at $y = 0$.
- Point-mass projectile (no rotational dynamics, spin, or lift).
- Zero atmospheric drag and zero wind.
- No planetary curvature or altitude-dependent gravity.
- No post-collision bouncing; simulation ends at the instantaneous pre-collision impact state.

## 2. Coordinate System & Units

- **Origin:** Launch horizontal coordinate $x = 0$; ground level $y = 0$.
- **Orientation:** $+x$ points right; $+y$ points upward.
- **Gravity:** Supplied as a positive magnitude $g$; vertical acceleration is $a_y = -g$.
- **Internal Units (SI):**
  - Time $t$: seconds (`s`)
  - Position $(x, y)$ and height $h_0$: metres (`m`)
  - Velocity $(v_x, v_y)$ and speed: metres per second (`m/s`)
  - Acceleration $(a_x, a_y)$: metres per second squared (`m/s²`)
  - Mass $m$: kilograms (`kg`)
  - Energy ($K, U, E$): joules (`J`)
- **Angles:** Supplied in degrees and converted internally to radians via $\theta = \alpha \cdot \pi / 180$.

## 3. Input Parameters & Application Bounds

| Parameter | Type | Unit | MVP Bounds | Default |
| --- | --- | --- | --- | --- |
| `initialVelocity` | `number` | m/s | `0` to `200` | `20` |
| `launchAngle` | `number` | degrees | `0` to `90` | `45` |
| `initialHeight` | `number` | m | `0` to `1000` | `0` |
| `gravity` | `number` | m/s² | `0.1` to `100` | `9.81` |
| `mass` | `number` | kg | `0.01` to `1000` | `1` |

*These bounds are educational application limits enforced by `validateProjectileParameters()`, not universal physical limits. Invalid inputs are never silently replaced with defaults.*

## 4. Gravity Presets

Approximate reference surface gravitational accelerations (m/s²) for idealized educational modeling:

| Preset ID | Body | Gravity (`m/s²`) |
| --- | --- | --- |
| `earth` | Earth | `9.81` |
| `moon` | Moon | `1.62` |
| `mars` | Mars | `3.71` |
| `jupiter` | Jupiter | `24.79` |

Custom positive gravity values within `[0.1, 100]` m/s² are also supported.

## 5. Mathematical Equations

Let $v_0$ be initial speed, $\theta$ be launch angle in radians, $h_0$ be initial height, $g > 0$ be gravitational acceleration, and $m > 0$ be mass.

**Initial velocity components** (with exact trig handling at $0^\circ$ and $90^\circ$):

$$v_{x0} = v_0 \cos\theta, \qquad v_{y0} = v_0 \sin\theta$$

**Kinematics at time $t \in [0, T]$:**

$$x(t) = v_{x0}\, t$$

$$y(t) = h_0 + v_{y0}\, t - \frac{1}{2} g t^2$$

$$v_x(t) = v_{x0}, \qquad v_y(t) = v_{y0} - g t$$

$$a_x = 0, \qquad a_y = -g$$

$$\text{speed}(t) = \sqrt{v_x(t)^2 + v_y(t)^2}$$

$$\phi(t) = \begin{cases} \text{atan2}(v_y(t), v_x(t)) \cdot \frac{180}{\pi} & \text{if } \text{speed}(t) > 10^{-12} \\ \text{null} & \text{otherwise} \end{cases}$$

## 6. Initial Height & Time of Flight

Setting $y(T) = 0$ yields the quadratic $\frac{1}{2} g T^2 - v_{y0} T - h_0 = 0$. The physically valid non-negative root is:

$$T = \frac{v_{y0} + \sqrt{v_{y0}^2 + 2 g h_0}}{g}$$

The simplified equal-height range formula $v_0^2 \sin(2\theta)/g$ is **not** used. Instead:

$$R = v_{x0}\, T, \qquad t_{\text{apex}} = \frac{v_{y0}}{g}, \qquad H_{\max} = h_0 + \frac{v_{y0}^2}{2g}, \qquad x_{\text{apex}} = v_{x0}\, t_{\text{apex}}$$

*Note: $45^\circ$ maximizes range only when launch height equals landing height ($h_0 = 0$). For elevated launches ($h_0 > 0$), the optimal angle is strictly less than $45^\circ$.*

## 7. Mechanical Energy

With ground level ($y = 0$) as the zero potential energy reference:

$$K(t) = \frac{1}{2} m \, \text{speed}(t)^2, \qquad U(t) = m g \, y(t), \qquad E(t) = K(t) + U(t)$$

$$E_0 = \frac{1}{2} m v_0^2 + m g h_0$$

In this idealized conservative system, $E(t) = E_0$ throughout flight.

## 8. Trajectory Sampling

`sampleProjectileTrajectory(parameters, sampleCount = 120, options?)`:
- Validates parameters, integer `sampleCount` (`[2, 2000]`), and optional finite `maxTime`.
- Computes elapsed time directly from index $t_i = \frac{T_{\text{end}} \cdot i}{N - 1}$ to avoid floating-point step drift.
- Includes exact launch ($t = 0$) and impact ($y = 0$) states.
- Returns a single initial state `[stateAtT0]` for zero-duration flights ($T = 0$).

## 9. Numerical Stability & Degenerate Cases

- **Exact `0°` and `90°` angles:** Use exact `{ cos: 1, sin: 0 }` and `{ cos: 0, sin: 1 }` so vertical launches yield exact `0` horizontal velocity and range.
- **Zero-speed direction:** Returns `null` rather than an arbitrary angle.
- **Clamping & ground guard:** Finite times outside `[0, T]` clamp to launch or pre-collision impact snapshots; tiny negative float residue at impact is clamped to `0`.
- **Non-finite inputs:** `NaN`, `±Infinity`, and invalid runtime types are explicitly rejected with `RangeError` or structured `ValidationError[]`.
- **Full precision:** No `toFixed()` or artificial rounding inside calculation functions.

## 10. Visualization Coordinate Mapping

`src/lib/visualization/coordinates.ts` provides a pure, framework-agnostic true-scale mapper:
- **Equal physical scale:** Horizontal and vertical axes share a single `pixelsPerMetre` value so a $45^\circ$ launch renders with an exact $45^\circ$ initial tangent.
- **Dynamic headroom:** Adds proportional padding (default `12%`, preview uses `14%`) without inflated minimum axis floors.
- **Degenerate safety:** Vertical-only, horizontal-at-ground, and zero-duration flights remain finite and centered cleanly.
- **Readable ticks:** `computeNiceTicks()` selects steps from $\{1, 2, 2.5, 5, 10\} \times 10^n$.

## 11. Testing Strategy

Automated Vitest unit tests (`tests/unit/`) verify 15 test groups (A–O) covering reference Earth/elevated/vertical/free-fall launches, planetary presets, complementary angles, optimal angle, mass independence, energy conservation, invariants, boundary inputs, validation errors, trajectory sampling, and coordinate round-trips.

Run via `npm run test` (single pass) or `npm run test:watch`.

## 12. Known Model Limitations

- Neglects air resistance, wind, Coriolis effects, and spin.
- Treats the projectile as a point mass and stops at first ground contact.
- Gravity is constant and surface-approximate.

## 13. Example Usage

```ts
import {
  DEFAULT_PROJECTILE_PARAMETERS,
  GRAVITY_PRESETS,
  calculateProjectileState,
  calculateProjectileSummary,
  sampleProjectileTrajectory,
  validateProjectileParameters,
} from "@/lib/physics";

const params = {
  ...DEFAULT_PROJECTILE_PARAMETERS,
  initialHeight: 10,
  gravity: GRAVITY_PRESETS.mars.gravity,
};

const validation = validateProjectileParameters(params);
if (validation.success) {
  const summary = calculateProjectileSummary(validation.data);
  const atApex = calculateProjectileState(validation.data, summary.timeToApex);
  const path = sampleProjectileTrajectory(validation.data, 120);
  console.log(summary.horizontalRange, atApex.velocity.y, path.length);
}
```
