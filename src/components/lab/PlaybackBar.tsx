"use client";

import { ArrowUpToLine, Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  PLAYBACK_SPEEDS,
  formatScientific,
  type PlaybackSpeed,
  type PlaybackStatus,
} from "@/lib/lab/projectile-lab";

interface PlaybackBarProps {
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly timeOfFlight: number;
  readonly timeToApex: number;
  readonly playbackSpeed: PlaybackSpeed;
  readonly hasValidationError: boolean;
  readonly onLaunch: () => void;
  readonly onPause: () => void;
  readonly onResume: () => void;
  readonly onRelaunch: () => void;
  readonly onReset: () => void;
  readonly onSeek: (time: number) => void;
  readonly onJumpToApex: () => void;
  readonly onSpeedChange: (speed: PlaybackSpeed) => void;
  readonly onAdjustParameters?: () => void;
}

export function PlaybackBar({
  status,
  elapsedTime,
  timeOfFlight,
  timeToApex,
  playbackSpeed,
  hasValidationError,
  onLaunch,
  onPause,
  onResume,
  onRelaunch,
  onReset,
  onSeek,
  onJumpToApex,
  onSpeedChange,
  onAdjustParameters,
}: PlaybackBarProps) {
  const isZeroDuration = timeOfFlight <= 0;
  const progressPercent = isZeroDuration ? 0 : Math.min(100, (elapsedTime / timeOfFlight) * 100);
  const apexPercent = isZeroDuration ? 0 : Math.min(100, (timeToApex / timeOfFlight) * 100);

  const handlePrimaryAction = () => {
    if (status === "running") {
      onPause();
    } else if (status === "paused") {
      onResume();
    } else if (status === "completed") {
      onRelaunch();
    } else {
      onLaunch();
    }
  };

  return (
    <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-xs">
      {/* Timeline scrubber */}
      <div className="mb-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <label
            htmlFor="lab-timeline"
            className="font-medium text-[var(--text-primary)]"
          >
            Timeline
          </label>
          <span className="font-[family-name:var(--font-mono)] tabular-nums text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">
              {formatScientific(elapsedTime)} s
            </span>{" "}
            / {formatScientific(timeOfFlight)} s ({progressPercent.toFixed(0)}%)
          </span>
        </div>

        <div className="relative flex h-6 items-center">
          {/* Apex marker indicator on timeline */}
          {!isZeroDuration && timeToApex > 0 && timeToApex < timeOfFlight && (
            <span
              style={{ left: `${apexPercent}%` }}
              className="pointer-events-none absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--scientific)]"
              title={`Apex at ${formatScientific(timeToApex)} s`}
              aria-hidden="true"
            />
          )}

          <input
            id="lab-timeline"
            type="range"
            min={0}
            max={isZeroDuration ? 1 : timeOfFlight}
            step={isZeroDuration ? 1 : Math.max(timeOfFlight / 500, 0.001)}
            value={isZeroDuration ? 0 : elapsedTime}
            disabled={isZeroDuration}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Simulation timeline scrubber in seconds"
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          />
        </div>

        {isZeroDuration && (
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            Immediate ground contact (0.00 s flight duration). Increase initial velocity or height to launch.
          </p>
        )}
      </div>

      {/* Controls row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handlePrimaryAction}
            disabled={hasValidationError || (isZeroDuration && status === "ready")}
            className="min-w-[104px]"
          >
            {status === "running" ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Pause
              </>
            ) : status === "paused" ? (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Resume
              </>
            ) : status === "completed" ? (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Relaunch
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Launch
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={onReset}
            disabled={status === "ready" && elapsedTime === 0}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onJumpToApex}
            disabled={isZeroDuration || timeToApex <= 0}
            title="Pause at maximum height"
          >
            <ArrowUpToLine className="h-3.5 w-3.5" aria-hidden="true" />
            Apex
          </Button>

          {onAdjustParameters && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onAdjustParameters}
              className="lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Parameters
            </Button>
          )}
        </div>

        {/* Speed selector */}
        <div
          role="group"
          aria-label="Playback speed"
          className="inline-flex items-center rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-0.5"
        >
          {PLAYBACK_SPEEDS.map((speed) => {
            const active = speed === playbackSpeed;
            return (
              <button
                key={speed}
                type="button"
                aria-pressed={active}
                onClick={() => onSpeedChange(speed)}
                className={`rounded-md px-2 py-1 font-[family-name:var(--font-mono)] text-[11px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  active
                    ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {speed}×
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
