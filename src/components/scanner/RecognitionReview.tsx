"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Pencil,
  Upload,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ParameterReviewField } from "@/components/scanner/ParameterReviewField";
import {
  GRAVITY_PRESETS,
  validateProjectileParameters,
  type ProjectileParameters,
} from "@/lib/physics";
import { validatePendulumParameters } from "@/lib/physics/pendulum";
import { validateSpringParameters } from "@/lib/physics/spring";
import type { PreparedSketch } from "@/lib/scanner";
import {
  buildLabTransferQuery,
  type NormalizedRecognition,
  type ParameterKey,
  type ParameterSource,
  type PendulumParameterKey,
  type SpringParameterKey,
} from "@/lib/recognition";
import { buildPendulumTransferQuery } from "@/lib/recognition/pendulum-transfer";
import { buildSpringTransferQuery } from "@/lib/recognition/spring-transfer";

const FIELD_ORDER: readonly ParameterKey[] = [
  "initialVelocity",
  "launchAngle",
  "initialHeight",
  "gravity",
  "mass",
];

const PENDULUM_FIELD_ORDER: readonly PendulumParameterKey[] = [
  "length",
  "releaseAngle",
  "mass",
  "gravity",
];

const SPRING_FIELD_ORDER: readonly SpringParameterKey[] = [
  "mass",
  "springConstant",
  "initialDisplacement",
  "initialVelocity",
  "dampingCoefficient",
];

function formatInitialDraft(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "";
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(4)));
}

interface RecognitionReviewProps {
  readonly prepared: PreparedSketch;
  readonly recognition: NormalizedRecognition;
  readonly onEditImage: () => void;
  readonly onReplaceImage: () => void;
  readonly onTrySample: () => void;
}

export function RecognitionReview({
  prepared,
  recognition,
  onEditImage,
  onReplaceImage,
  onTrySample,
}: RecognitionReviewProps) {
  const router = useRouter();
  const previewUrl = useMemo(() => URL.createObjectURL(prepared.blob), [prepared.blob]);

  useEffect(() => {
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const [drafts, setDrafts] = useState<Record<ParameterKey, string>>(() => ({
    initialVelocity: formatInitialDraft(recognition.parameters.initialVelocity.value),
    launchAngle: formatInitialDraft(recognition.parameters.launchAngle.value),
    initialHeight: formatInitialDraft(recognition.parameters.initialHeight.value),
    gravity: formatInitialDraft(recognition.parameters.gravity.value),
    mass: formatInitialDraft(recognition.parameters.mass.value),
  }));

  const [sources, setSources] = useState<Record<ParameterKey, ParameterSource>>(() => ({
    initialVelocity: recognition.parameters.initialVelocity.source,
    launchAngle: recognition.parameters.launchAngle.source,
    initialHeight: recognition.parameters.initialHeight.source,
    gravity: recognition.parameters.gravity.source,
    mass: recognition.parameters.mass.source,
  }));

  const [confirmedFields, setConfirmedFields] = useState<Partial<Record<ParameterKey, boolean>>>({});

  const parsedCandidate = useMemo(() => {
    const numOrNaN = (s: string) => (s.trim() === "" ? NaN : Number(s));
    return {
      initialVelocity: numOrNaN(drafts.initialVelocity),
      launchAngle: numOrNaN(drafts.launchAngle),
      initialHeight: numOrNaN(drafts.initialHeight),
      gravity: numOrNaN(drafts.gravity),
      mass: numOrNaN(drafts.mass),
    };
  }, [drafts]);

  const validation = useMemo(
    () => validateProjectileParameters(parsedCandidate),
    [parsedCandidate]
  );

  const fieldErrors = useMemo(() => {
    const map: Partial<Record<ParameterKey, string>> = {};
    if (!validation.success) {
      for (const err of validation.errors) {
        map[err.field as ParameterKey] = err.message;
      }
    }
    return map;
  }, [validation]);

  const hasUnconfirmed = FIELD_ORDER.some(
    (key) => sources[key] === "uncertain" && !confirmedFields[key]
  );

  const canOpenSimulation = validation.success && !hasUnconfirmed;

  const handleFieldChange = (key: ParameterKey, nextValue: string) => {
    setDrafts((prev) => ({ ...prev, [key]: nextValue }));
    setSources((prev) => ({ ...prev, [key]: nextValue.trim() === "" ? "missing" : "edited" }));
    setConfirmedFields((prev) => ({ ...prev, [key]: true }));
  };

  const handleConfirmField = (key: ParameterKey) => {
    setConfirmedFields((prev) => ({ ...prev, [key]: true }));
    setSources((prev) => ({
      ...prev,
      [key]: prev[key] === "uncertain" ? "edited" : prev[key],
    }));
  };

  const isPendulum =
    recognition.classification === "simple_pendulum" &&
    Boolean(recognition.pendulumParameters);

  const [pendulumDrafts, setPendulumDrafts] = useState<Record<PendulumParameterKey, string>>(() => ({
    length: formatInitialDraft(recognition.pendulumParameters?.length.value ?? null),
    releaseAngle: formatInitialDraft(recognition.pendulumParameters?.releaseAngle.value ?? null),
    mass: formatInitialDraft(recognition.pendulumParameters?.mass.value ?? null),
    gravity: formatInitialDraft(recognition.pendulumParameters?.gravity.value ?? null),
  }));

  const [pendulumSources, setPendulumSources] = useState<Record<PendulumParameterKey, ParameterSource>>(() => ({
    length: recognition.pendulumParameters?.length.source ?? "suggested",
    releaseAngle: recognition.pendulumParameters?.releaseAngle.source ?? "suggested",
    mass: recognition.pendulumParameters?.mass.source ?? "suggested",
    gravity: recognition.pendulumParameters?.gravity.source ?? "suggested",
  }));

  const [pendulumConfirmed, setPendulumConfirmed] = useState<Partial<Record<PendulumParameterKey, boolean>>>({});

  const pendulumValidation = useMemo(() => {
    const numOrNaN = (s: string) => (s.trim() === "" ? NaN : Number(s));
    return validatePendulumParameters({
      length: numOrNaN(pendulumDrafts.length),
      releaseAngle: numOrNaN(pendulumDrafts.releaseAngle),
      mass: numOrNaN(pendulumDrafts.mass),
      gravity: numOrNaN(pendulumDrafts.gravity),
      initialAngularVelocity: 0,
    });
  }, [pendulumDrafts]);

  const pendulumFieldErrors = useMemo(() => {
    const map: Partial<Record<PendulumParameterKey, string>> = {};
    if (!pendulumValidation.success) {
      for (const err of pendulumValidation.errors) {
        map[err.field as PendulumParameterKey] = err.message;
      }
    }
    return map;
  }, [pendulumValidation]);

  const pendulumUnconfirmed = PENDULUM_FIELD_ORDER.some(
    (key) => pendulumSources[key] === "uncertain" && !pendulumConfirmed[key]
  );

  const canOpenPendulum = pendulumValidation.success && !pendulumUnconfirmed;

  const handlePendulumFieldChange = (key: PendulumParameterKey, nextValue: string) => {
    setPendulumDrafts((prev) => ({ ...prev, [key]: nextValue }));
    setPendulumSources((prev) => ({ ...prev, [key]: nextValue.trim() === "" ? "missing" : "edited" }));
    setPendulumConfirmed((prev) => ({ ...prev, [key]: true }));
  };

  const handlePendulumConfirm = (key: PendulumParameterKey) => {
    setPendulumConfirmed((prev) => ({ ...prev, [key]: true }));
    setPendulumSources((prev) => ({
      ...prev,
      [key]: prev[key] === "uncertain" ? "edited" : prev[key],
    }));
  };

  const handleOpenPendulum = () => {
    if (!pendulumValidation.success || pendulumUnconfirmed) return;
    const query = buildPendulumTransferQuery(
      pendulumValidation.data,
      prepared.source === "sample" ? "sample" : "scan"
    );
    router.push(`/lab/pendulum?${query}`);
  };

  const isSpring =
    recognition.classification === "spring_mass" &&
    Boolean(recognition.springParameters);

  const [springDrafts, setSpringDrafts] = useState<Record<SpringParameterKey, string>>(() => ({
    mass: formatInitialDraft(recognition.springParameters?.mass.value ?? null),
    springConstant: formatInitialDraft(recognition.springParameters?.springConstant.value ?? null),
    initialDisplacement: formatInitialDraft(recognition.springParameters?.initialDisplacement.value ?? null),
    initialVelocity: formatInitialDraft(recognition.springParameters?.initialVelocity.value ?? null),
    dampingCoefficient: formatInitialDraft(recognition.springParameters?.dampingCoefficient.value ?? null),
  }));

  const [springSources, setSpringSources] = useState<Record<SpringParameterKey, ParameterSource>>(() => ({
    mass: recognition.springParameters?.mass.source ?? "suggested",
    springConstant: recognition.springParameters?.springConstant.source ?? "suggested",
    initialDisplacement: recognition.springParameters?.initialDisplacement.source ?? "suggested",
    initialVelocity: recognition.springParameters?.initialVelocity.source ?? "suggested",
    dampingCoefficient: recognition.springParameters?.dampingCoefficient.source ?? "suggested",
  }));

  const [springConfirmed, setSpringConfirmed] = useState<Partial<Record<SpringParameterKey, boolean>>>({});

  const springValidation = useMemo(() => {
    const numOrNaN = (s: string) => (s.trim() === "" ? NaN : Number(s));
    return validateSpringParameters({
      mass: numOrNaN(springDrafts.mass),
      springConstant: numOrNaN(springDrafts.springConstant),
      initialDisplacement: numOrNaN(springDrafts.initialDisplacement),
      initialVelocity: numOrNaN(springDrafts.initialVelocity),
      dampingCoefficient: numOrNaN(springDrafts.dampingCoefficient),
    });
  }, [springDrafts]);

  const springFieldErrors = useMemo(() => {
    const map: Partial<Record<SpringParameterKey, string>> = {};
    if (!springValidation.success) {
      for (const err of springValidation.errors) {
        map[err.field as SpringParameterKey] = err.message;
      }
    }
    return map;
  }, [springValidation]);

  const springUnconfirmed = SPRING_FIELD_ORDER.some(
    (key) => springSources[key] === "uncertain" && !springConfirmed[key]
  );

  const canOpenSpring = springValidation.success && !springUnconfirmed;

  const handleSpringFieldChange = (key: SpringParameterKey, nextValue: string) => {
    setSpringDrafts((prev) => ({ ...prev, [key]: nextValue }));
    setSpringSources((prev) => ({ ...prev, [key]: nextValue.trim() === "" ? "missing" : "edited" }));
    setSpringConfirmed((prev) => ({ ...prev, [key]: true }));
  };

  const handleSpringConfirm = (key: SpringParameterKey) => {
    setSpringConfirmed((prev) => ({ ...prev, [key]: true }));
    setSpringSources((prev) => ({
      ...prev,
      [key]: prev[key] === "uncertain" ? "edited" : prev[key],
    }));
  };

  const handleOpenSpring = () => {
    if (!springValidation.success || springUnconfirmed) return;
    const query = buildSpringTransferQuery(
      springValidation.data,
      prepared.source === "sample" ? "sample" : "scan"
    );
    router.push(`/lab/spring?${query}`);
  };

  const handlePresetGravity = (presetKey: "earth" | "moon" | "mars" | "jupiter") => {
    const g = GRAVITY_PRESETS[presetKey].gravity;
    if (isPendulum) {
      handlePendulumFieldChange("gravity", String(g));
    } else {
      handleFieldChange("gravity", String(g));
    }
  };

  const handleOpenSimulation = () => {
    if (!validation.success || hasUnconfirmed) return;
    const params: ProjectileParameters = validation.data;
    const query = buildLabTransferQuery(
      params,
      prepared.source === "sample" ? "sample" : "scan"
    );
    router.push(`/lab/projectile?${query}`);
  };

  // Unsupported / unrelated / ambiguous outcomes
  if (!recognition.isSupported) {
    const heading =
      recognition.classification === "unrelated"
        ? "We couldn't find a supported physics experiment."
        : recognition.classification === "unsupported"
        ? "This experiment isn't supported yet."
        : "This diagram needs a clearer photo.";

    return (
      <div className="overflow-hidden rounded-[16px] border border-amber-200 bg-[var(--surface)] shadow-xs">
        <div className="flex items-start gap-3 border-b border-amber-100 bg-amber-50/70 px-5 py-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-amber-950">
              {heading}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              {recognition.summary ||
                "PaperPortal currently supports projectile motion, elevated launches, horizontal launches, vertical launches, and free fall."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <div className="overflow-hidden rounded-[12px] border border-[#1E2D45] bg-[#0B1220]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Submitted diagram"
                className="aspect-[4/3] w-full object-contain"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:col-span-7">
            {recognition.warnings.length > 0 && (
              <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                {recognition.warnings.map((w) => (
                  <li key={w} className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={onReplaceImage}>
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Try another image
              </Button>
              <Button variant="secondary" size="sm" onClick={onEditImage}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit image
              </Button>
              <Button variant="ghost" size="sm" onClick={onTrySample}>
                Try a sample
              </Button>
              <ButtonLink href="/lab/projectile" variant="secondary" size="sm">
                Open manual lab
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-emerald-50/50 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-emerald-800">
              Experiment recognized
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-[var(--text-primary)]">
              {recognition.experimentTitle}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onEditImage}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit image
          </Button>
          <Button variant="ghost" size="sm" onClick={onReplaceImage}>
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Scan another
          </Button>
        </div>
      </div>

      {/* Review workspace */}
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12">
        {/* Left: preview + summary */}
        <div className="space-y-3 lg:col-span-5">
          <div className="overflow-hidden rounded-[12px] border border-[#1E2D45] bg-[#0B1220]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Recognized physics diagram"
              className="aspect-[16/10] w-full object-contain lg:aspect-[4/3]"
            />
          </div>

          {recognition.summary && (
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {recognition.summary}
            </p>
          )}

          {recognition.warnings.length > 0 && (
            <div className="rounded-[10px] border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
              <p className="font-semibold">Review notes</p>
              <ul className="mt-1 space-y-1">
                {recognition.warnings.map((warning) => (
                  <li key={warning}>• {warning}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Quick gravity preset chips (projectile & pendulum only — not horizontal spring) */}
          {!isSpring && (
            <div>
              <p className="mb-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                Quick gravity presets
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(["earth", "moon", "mars", "jupiter"] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetGravity(preset)}
                    className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-blue-300 hover:bg-[var(--accent-soft)]"
                  >
                    {GRAVITY_PRESETS[preset].name} ({GRAVITY_PRESETS[preset].gravity})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: editable scientific parameters */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          {isSpring && recognition.springParameters ? (
            <>
              {SPRING_FIELD_ORDER.map((key) => {
                const param = recognition.springParameters![key];
                const issue =
                  springFieldErrors[key] ??
                  (springSources[key] === "uncertain" && !springConfirmed[key]
                    ? param.issue
                    : null);

                return (
                  <ParameterReviewField
                    key={key}
                    fieldKey={key}
                    label={param.label}
                    unit={param.targetUnit}
                    draftValue={springDrafts[key]}
                    source={springSources[key]}
                    note={param.note}
                    issue={issue}
                    confirmed={Boolean(springConfirmed[key])}
                    needsConfirmation={springSources[key] === "uncertain"}
                    onChange={(val) => handleSpringFieldChange(key, val)}
                    onConfirm={() => handleSpringConfirm(key)}
                  />
                );
              })}

              <div className="mt-2 flex flex-col gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[var(--text-secondary)]">
                  {canOpenSpring
                    ? "Spring-mass parameters are validated and ready to simulate."
                    : "Resolve or confirm highlighted fields to open the spring lab."}
                </p>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleOpenSpring}
                  disabled={!canOpenSpring}
                  className="shrink-0"
                >
                  Open spring lab
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </>
          ) : isPendulum && recognition.pendulumParameters ? (
            <>
              {PENDULUM_FIELD_ORDER.map((key) => {
                const param = recognition.pendulumParameters![key];
                const issue =
                  pendulumFieldErrors[key] ??
                  (pendulumSources[key] === "uncertain" && !pendulumConfirmed[key]
                    ? param.issue
                    : null);

                return (
                  <ParameterReviewField
                    key={key}
                    fieldKey={key}
                    label={param.label}
                    unit={param.targetUnit}
                    draftValue={pendulumDrafts[key]}
                    source={pendulumSources[key]}
                    note={param.note}
                    issue={issue}
                    confirmed={Boolean(pendulumConfirmed[key])}
                    needsConfirmation={pendulumSources[key] === "uncertain"}
                    onChange={(val) => handlePendulumFieldChange(key, val)}
                    onConfirm={() => handlePendulumConfirm(key)}
                  />
                );
              })}

              <div className="mt-2 flex flex-col gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[var(--text-secondary)]">
                  {canOpenPendulum
                    ? "Pendulum parameters are validated and ready to simulate."
                    : "Resolve or confirm highlighted fields to open the pendulum lab."}
                </p>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleOpenPendulum}
                  disabled={!canOpenPendulum}
                  className="shrink-0"
                >
                  Open pendulum lab
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </>
          ) : (
            <>
              {FIELD_ORDER.map((key) => {
                const param = recognition.parameters[key];
                const issue =
                  fieldErrors[key] ??
                  (sources[key] === "uncertain" && !confirmedFields[key]
                    ? param.issue
                    : null);

                return (
                  <ParameterReviewField
                    key={key}
                    fieldKey={key}
                    label={param.label}
                    unit={param.targetUnit}
                    draftValue={drafts[key]}
                    source={sources[key]}
                    note={param.note}
                    issue={issue}
                    confirmed={Boolean(confirmedFields[key])}
                    needsConfirmation={sources[key] === "uncertain"}
                    onChange={(val) => handleFieldChange(key, val)}
                    onConfirm={() => handleConfirmField(key)}
                  />
                );
              })}

              <div className="mt-2 flex flex-col gap-2 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[var(--text-secondary)]">
                  {canOpenSimulation
                    ? "Parameters are validated and ready to simulate."
                    : "Resolve or confirm highlighted fields to open the simulation."}
                </p>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleOpenSimulation}
                  disabled={!canOpenSimulation}
                  className="shrink-0"
                >
                  Open simulation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
