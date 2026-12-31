import type { PendulumPredictions, PendulumState } from "@/lib/physics/pendulum";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface PendulumTelemetryBarProps {
  readonly predictions: PendulumPredictions;
  readonly currentState: PendulumState;
}

export function PendulumTelemetryBar({
  predictions,
  currentState,
}: PendulumTelemetryBarProps) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
      {/* Predicted motion */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs lg:col-span-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
            {predictions.isStationary ? "Limiting predictions" : "Predicted motion"}
          </h2>
          {!predictions.isStationary && (
            <span className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--text-secondary)]">
              Approx err: {formatScientific(predictions.approximationErrorPercent)}%
            </span>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {predictions.isStationary ? "T (limit)" : "Period (T)"}
            </div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(predictions.nonlinearPeriod, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Small-angle</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(predictions.smallAnglePeriod, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Frequency</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(predictions.frequency, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">Hz</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">vₘₐₓ</div>
            <div className="mt-0.5 font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(predictions.maxSpeed, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m/s</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live telemetry */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs lg:col-span-7">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
          Live telemetry
        </h2>
        <div className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2.5 sm:grid-cols-6">
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">θ</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.angleDeg, 1)}°
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">ω</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.angularVelocity)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">rad/s</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">α</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.angularAcceleration)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">rad/s²</span>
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
            <div className="text-[11px] text-[var(--text-secondary)]">Height</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.heightAboveLowest, 3)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">m</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">Tension</div>
            <div className="font-[family-name:var(--font-mono)] text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatScientific(currentState.tension, 2)}{" "}
              <span className="text-[10px] font-normal text-[var(--text-secondary)]">N</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
