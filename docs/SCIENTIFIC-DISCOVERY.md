# PaperPortal — Scientific Discovery Studio

Phase 06 expands `/lab/projectile` into four unified workspace modes powered by the single authoritative deterministic physics engine (`src/lib/physics/`), with zero additional AI API calls.

## Workspace Modes

1. **Simulation:** Interactive single-experiment true-scale canvas, planetary environments, display toggles, playback bar, telemetry, and energy distribution bar.
2. **Compare Worlds:** Renders Earth, Moon, Mars, Jupiter (and optional Custom) on **one shared `1:1` coordinate system** with simultaneous shared physical-time playback (`Launch all`), distinct line styles/markers, comparative table, and deterministic insights.
3. **Graphs:** Four Recharts time-series plots synchronized with the active simulation timeline (click any chart to seek):
   - Height vs Time (`y(t)` in `m`)
   - Velocity vs Time (`vx`, signed `vy`, and `speed` in `m/s`)
   - Energy vs Time (`KE`, `PE`, conserved `Total E` in `J`)
   - Horizontal Distance vs Time (`x(t)` in `m`)
4. **Equations:** Safe KaTeX rendering (`trust: false`) showing symbolic formulas, live numerical substitutions, and computed results. Automatically selects general quadratic flight-time and range formulas when `h₀ > 0 m`.

## Guided Physics Discoveries

Five deterministic presets preserve the student's current experiment:
- **Complementary Angles** (`30°` vs `60°` at `h₀ = 0 m`)
- **Does Mass Matter?** (`1 kg` vs `10 kg`)
- **Maximum Range** (`15°`, `30°`, `45°`, `60°`, `75°`)
- **Half Gravity** (`g` vs `½g`)
- **Energy Conservation** (jumps to apex and opens synchronized Energy vs Time graph)

## Free-Fall Zero-Velocity Fix

When `initialVelocity === 0`, the lab no longer draws a misleading horizontal aiming arrow at launch. Instead, it displays a stationary release label (`v₀ = 0 m/s`), and free-fall angles remain clearly marked as not applicable.

## No Extra AI Calls

All comparisons, graphs, equations, and insights are computed deterministically inside the browser from `src/lib/discovery/` using `@/lib/physics`.
