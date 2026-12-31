"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  sampleSpringTrajectory,
  type SpringParameters,
  type SpringPredictions,
  type SpringState,
} from "@/lib/physics/spring";
import { formatScientific } from "@/lib/lab/projectile-lab";

interface SpringGraphsWorkspaceProps {
  readonly parameters: SpringParameters;
  readonly predictions: SpringPredictions;
  readonly currentState: SpringState;
  readonly showEnvelope: boolean;
  readonly onSeek: (time: number) => void;
}

function fmtAxis(val: number): string {
  if (!Number.isFinite(val) || Math.abs(val) < 1e-6) return "0";
  const n = Math.abs(val) >= 100 ? Math.round(val) : Number(val.toFixed(2));
  return Object.is(n, -0) ? "0" : String(n);
}

export function SpringGraphsWorkspace({
  parameters,
  predictions,
  currentState,
  showEnvelope,
  onSeek,
}: SpringGraphsWorkspaceProps) {
  const data = useMemo(
    () => sampleSpringTrajectory(parameters, 240, predictions.observationWindow),
    [parameters, predictions.observationWindow]
  );

  const phaseData = useMemo(
    () => data.map((d) => ({ x: d.displacement, v: d.velocity })),
    [data]
  );

  const handleClick = (state: { activeLabel?: string | number } | null | undefined) => {
    const raw = state?.activeLabel;
    if (raw === undefined) return;
    const t = Number(raw);
    if (!Number.isFinite(t)) return;
    onSeek(Math.min(Math.max(t, 0), predictions.observationWindow));
  };

  const t = currentState.time;
  const hasEnvelope = showEnvelope && predictions.regime === "underdamped";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--text-secondary)]">
        <span>Click any time-series graph to seek the shared timeline (exact analytical solution).</span>
        <span className="font-[family-name:var(--font-mono)] font-semibold tabular-nums text-[var(--text-primary)]">
          t = {formatScientific(t)} s
        </span>
      </div>

      {predictions.isStationary && (
        <div className="rounded-[12px] border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          Both initial displacement and initial velocity are zero — the mass remains at equilibrium. Stretch the mass or set v₀ to view oscillations.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 1. Displacement vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Displacement vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Signed x(t) in metres</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#2563EB]">
              {formatScientific(currentState.displacement, 3)} m
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" />
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.25} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val, name) => [`${formatScientific(Number(val), 3)} m`, String(name)]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                {hasEnvelope && <Line type="monotone" dataKey="envelope" name="Decay envelope" stroke="#94A3B8" strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />}
                <Line type="monotone" dataKey="displacement" name="x (m)" stroke="#2563EB" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Velocity vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Velocity vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Signed v(t) in m/s</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#0D9488]">
              {formatScientific(currentState.velocity)} m/s
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" />
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.25} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val) => [`${formatScientific(Number(val))} m/s`, "Velocity"]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Line type="monotone" dataKey="velocity" name="v (m/s)" stroke="#0D9488" strokeWidth={2.2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3. Forces vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Forces vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Spring, damping, and net force (N)</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#F97316]">
              Fₙₑₜ {formatScientific(currentState.netForce)} N
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" />
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.25} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val, name) => [`${formatScientific(Number(val))} N`, String(name)]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="springForce" name="Spring (Fₛ)" stroke="#38BDF8" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="dampingForce" name="Damping (F_d)" stroke="#A855F7" strokeWidth={1.8} strokeDasharray="5 3" dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="netForce" name="Net (Fₙₑₜ)" stroke="#F97316" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 4. Energy vs Time */}
        <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Energy vs Time
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">KE, elastic PE, mechanical, and dissipated energy (J)</p>
            </div>
            <span className="font-[family-name:var(--font-mono)] text-xs font-semibold tabular-nums text-[#8B5CF6]">
              E<sub>mech</sub> {formatScientific(currentState.energy.mechanical, 3)} J
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} onClick={handleClick} margin={{ top: 8, right: 12, bottom: 14, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="time" type="number" domain={[0, "dataMax"]} tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" label={{ value: "t (s)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }} />
                <YAxis tickFormatter={fmtAxis} fontSize={11} stroke="#64748B" domain={[0, (max: number) => (max <= 0 ? 1 : max * 1.12)]} />
                <ReferenceLine x={t} stroke="#F97316" strokeWidth={2} />
                <Tooltip formatter={(val, name) => [`${formatScientific(Number(val), 3)} J`, String(name)]} labelFormatter={(l) => `t = ${formatScientific(Number(l))} s`} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line type="monotone" dataKey="kineticEnergy" name="KE" stroke="#3B82F6" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="potentialEnergy" name="PE" stroke="#14B8A6" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="mechanicalEnergy" name="Mechanical energy" stroke="#8B5CF6" strokeWidth={1.8} strokeDasharray="5 3" dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="dissipatedEnergy" name="Dissipated energy" stroke="#F97316" strokeWidth={1.9} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Full-width Phase Space Portrait: v vs x */}
      <section className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
              Phase Space — Velocity vs Displacement
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {predictions.isStationary
                ? "The mass remains at equilibrium with zero displacement and velocity."
                : predictions.regime === "undamped"
                ? "Each point represents displacement and velocity. The closed ellipse shows that mechanical energy remains constant."
                : predictions.regime === "underdamped"
                ? "The trajectory spirals inward as damping transfers mechanical energy to the surroundings."
                : predictions.regime === "critical"
                ? "The trajectory approaches equilibrium without repeated oscillations."
                : "The trajectory approaches equilibrium through two exponentially decaying modes."}
            </p>
          </div>
          <span className="font-[family-name:var(--font-mono)] text-xs tabular-nums text-[var(--text-primary)]">
            ({formatScientific(currentState.displacement, 3)} m, {formatScientific(currentState.velocity)} m/s)
          </span>
        </div>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 20, bottom: 18, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                dataKey="x"
                name="Displacement"
                unit=" m"
                tickFormatter={fmtAxis}
                fontSize={11}
                stroke="#64748B"
                label={{ value: "x (m)", position: "insideBottomRight", offset: -8, fontSize: 11, fill: "#64748B" }}
              />
              <YAxis
                type="number"
                dataKey="v"
                name="Velocity"
                unit=" m/s"
                tickFormatter={fmtAxis}
                fontSize={11}
                stroke="#64748B"
                label={{ value: "v (m/s)", angle: -90, position: "insideLeft", fontSize: 11, fill: "#64748B" }}
              />
              <ReferenceLine x={0} stroke="#94A3B8" strokeWidth={1.25} />
              <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1.25} />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                formatter={(val, name) => [`${formatScientific(Number(val), 3)}`, String(name)]}
              />
              <Scatter
                name="Trajectory"
                data={phaseData}
                fill="#2563EB"
                line={{ stroke: "#2563EB", strokeWidth: 2 }}
                lineType="joint"
                shape={() => <></>}
                isAnimationActive={false}
              />
              <ReferenceDot
                x={parameters.initialDisplacement}
                y={parameters.initialVelocity}
                r={5}
                fill="#14B8A6"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
              <ReferenceDot
                x={currentState.displacement}
                y={currentState.velocity}
                r={6}
                fill="#F97316"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
