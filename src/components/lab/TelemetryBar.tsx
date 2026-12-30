import type { ProjectileState, ProjectileSummary } from "@/lib/physics";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface TelemetryBarProps {
  readonly summary: ProjectileSummary;
  readonly currentState: ProjectileState;
}

export function TelemetryBar({ summary, currentState }: TelemetryBarProps) {
  const directionText =
    currentState.directionDegrees === null
      ? "—"
      : `${formatScientific(currentState.directionDegrees, 1)}°`;

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      {/* Whole-flight predicted summary */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs lg:col-span-5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Predicted flight
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Range</div>
            <div
              data-testid="lab-range"
              className="mt-0.5 font-[family-name:var(--font-mono)] text-base font-semibold tabular-nums text-[var(--text-primary)]"
            >
              {formatScientific(summary.horizontalRange)}{" "}
              <span className="text-xs font-normal text-[var(--text-secondary)]">m</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Max height</div>
            <div
              data-testid="lab-height"
              className="mt-0.5 font-[family-name:var(--font-mono)] text-base font-semibold tabular-nums text-[var(--text-primary)]"
            >
              {formatScientific(summary.maximumHeight)}{" "}
              <span className="text-xs font-normal text-[var(--text-secondary)]">m</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Flight time</div>
            <div
              data-testid="lab-flight-time"
              className="mt-0.5 font-[family-name:var(--font-mono)] text-base font-semibold tabular-nums text-[var(--text-primary)]"
            >
              {formatScientific(summary.timeOfFlight)}{" "}
              <span className="text-xs font-normal text-[var(--text-secondary)]">s</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live instantaneous telemetry */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs lg:col-span-7">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Live telemetry
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2.5 sm:grid-cols-6">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">x</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.position.x)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">y</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.position.y)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">vₓ</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.velocity.x)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m/s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">vᵧ</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.velocity.y)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m/s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Speed</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.speed)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m/s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Angle</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {directionText}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
