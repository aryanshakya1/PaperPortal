"use client";

import { useEffect, useRef } from "react";
import type { PlaybackSpeed, PlaybackStatus } from "@/lib/lab/projectile-lab";

interface UseSimulationClockOptions {
  readonly status: PlaybackStatus;
  readonly elapsedTime: number;
  readonly timeOfFlight: number;
  readonly playbackSpeed: PlaybackSpeed;
  readonly onTick: (nextTime: number) => void;
  readonly onVisibilityPause: () => void;
}

/**
 * Computes the next physical elapsed time from a wall-clock frame delta
 * and playback speed multiplier, clamped to `[0, timeOfFlight]`.
 */
export function advanceSimulationTime(
  currentTime: number,
  deltaSeconds: number,
  playbackSpeed: number,
  timeOfFlight: number
): number {
  if (!Number.isFinite(timeOfFlight) || timeOfFlight <= 0) return 0;
  const safeDelta = Number.isFinite(deltaSeconds) && deltaSeconds > 0 ? deltaSeconds : 0;
  const safeSpeed = Number.isFinite(playbackSpeed) && playbackSpeed > 0 ? playbackSpeed : 1;
  return Math.min(Math.max(currentTime + safeDelta * safeSpeed, 0), timeOfFlight);
}

/**
 * Timestamp-based requestAnimationFrame clock hook.
 *
 * - Never relies on frame counts.
 * - Changing `playbackSpeed` preserves `elapsedTime` with zero time jumps.
 * - Automatically pauses when the browser tab becomes hidden.
 * - Cleans up active frames on pause, completion, or unmount.
 */
export function useSimulationClock({
  status,
  elapsedTime,
  timeOfFlight,
  playbackSpeed,
  onTick,
  onVisibilityPause,
}: UseSimulationClockOptions): void {
  const rafRef = useRef<number | null>(null);
  const lastTimestampRef = useRef<number | null>(null);
  const currentTimeRef = useRef<number>(elapsedTime);
  const speedRef = useRef<number>(playbackSpeed);
  const flightTimeRef = useRef<number>(timeOfFlight);
  const onTickRef = useRef(onTick);
  const onVisibilityPauseRef = useRef(onVisibilityPause);

  useEffect(() => {
    currentTimeRef.current = elapsedTime;
  }, [elapsedTime]);

  useEffect(() => {
    speedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    flightTimeRef.current = timeOfFlight;
  }, [timeOfFlight]);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  useEffect(() => {
    onVisibilityPauseRef.current = onVisibilityPause;
  }, [onVisibilityPause]);

  // Pause active playback if the document becomes hidden to prevent fast-forwarding on return.
  useEffect(() => {
    if (status !== "running") return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        onVisibilityPauseRef.current();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [status]);

  useEffect(() => {
    const stopLoop = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastTimestampRef.current = null;
    };

    if (status !== "running" || flightTimeRef.current <= 0) {
      stopLoop();
      return;
    }

    const step = (timestamp: number) => {
      if (lastTimestampRef.current === null) {
        lastTimestampRef.current = timestamp;
        rafRef.current = requestAnimationFrame(step);
        return;
      }

      const deltaSeconds = (timestamp - lastTimestampRef.current) / 1000;
      lastTimestampRef.current = timestamp;

      const nextTime = advanceSimulationTime(
        currentTimeRef.current,
        deltaSeconds,
        speedRef.current,
        flightTimeRef.current
      );

      currentTimeRef.current = nextTime;
      onTickRef.current(nextTime);

      if (nextTime >= flightTimeRef.current) {
        stopLoop();
        return;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return stopLoop;
  }, [status]);
}
