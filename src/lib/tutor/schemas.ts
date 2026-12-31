import { z } from "zod";
import { PROJECTILE_BOUNDS } from "@/lib/physics";
import { PENDULUM_BOUNDS } from "@/lib/physics/pendulum";
import { SPRING_BOUNDS } from "@/lib/physics/spring";

export const TUTOR_LIMITS = {
  maxBodyBytes: 32 * 1024,
  maxQuestionChars: 1500,
  maxHistoryMessages: 6,
  maxHistoryMessageChars: 1200,
  maxTotalHistoryChars: 5000,
  maxAnswerChars: 2400,
  maxEquations: 3,
  maxFollowUps: 3,
  maxOutputTokens: 900,
  providerTimeoutMs: 22_000,
} as const;

const finiteNumber = z.number().finite();

const workspaceSchema = z.enum(["simulation", "compare", "graphs", "equations"]);
const gravityPresetSchema = z.enum(["earth", "moon", "mars", "jupiter"]);

const projectileSnapshotSchema = z.object({
  lab: z.literal("projectile"),
  workspace: workspaceSchema,
  environment: z.string().trim().min(1).max(40),
  elapsedTime: finiteNumber.min(0).max(10_000),
  playbackStatus: z.string().trim().min(1).max(24),
  activeDiscovery: z.string().trim().min(1).max(80).nullable(),
  parameters: z.object({
    initialVelocity: finiteNumber.min(PROJECTILE_BOUNDS.initialVelocity.min).max(PROJECTILE_BOUNDS.initialVelocity.max),
    launchAngle: finiteNumber.min(PROJECTILE_BOUNDS.launchAngle.min).max(PROJECTILE_BOUNDS.launchAngle.max),
    initialHeight: finiteNumber.min(PROJECTILE_BOUNDS.initialHeight.min).max(PROJECTILE_BOUNDS.initialHeight.max),
    gravity: finiteNumber.min(PROJECTILE_BOUNDS.gravity.min).max(PROJECTILE_BOUNDS.gravity.max),
    mass: finiteNumber.min(PROJECTILE_BOUNDS.mass.min).max(PROJECTILE_BOUNDS.mass.max),
  }),
});

const pendulumSnapshotSchema = z.object({
  lab: z.literal("pendulum"),
  workspace: workspaceSchema,
  environment: z.string().trim().min(1).max(40),
  elapsedTime: finiteNumber.min(0).max(10_000),
  playbackStatus: z.string().trim().min(1).max(24),
  activeDiscovery: z.string().trim().min(1).max(80).nullable(),
  parameters: z.object({
    length: finiteNumber.min(PENDULUM_BOUNDS.length.min).max(PENDULUM_BOUNDS.length.max),
    releaseAngle: finiteNumber.min(PENDULUM_BOUNDS.releaseAngle.min).max(PENDULUM_BOUNDS.releaseAngle.max),
    mass: finiteNumber.min(PENDULUM_BOUNDS.mass.min).max(PENDULUM_BOUNDS.mass.max),
    gravity: finiteNumber.min(PENDULUM_BOUNDS.gravity.min).max(PENDULUM_BOUNDS.gravity.max),
    initialAngularVelocity: finiteNumber.min(-10).max(10),
  }),
});

const springSnapshotSchema = z.object({
  lab: z.literal("spring"),
  workspace: workspaceSchema,
  elapsedTime: finiteNumber.min(0).max(10_000),
  playbackStatus: z.string().trim().min(1).max(24),
  activeDiscovery: z.string().trim().min(1).max(80).nullable(),
  parameters: z.object({
    mass: finiteNumber.min(SPRING_BOUNDS.mass.min).max(SPRING_BOUNDS.mass.max),
    springConstant: finiteNumber.min(SPRING_BOUNDS.springConstant.min).max(SPRING_BOUNDS.springConstant.max),
    initialDisplacement: finiteNumber
      .min(SPRING_BOUNDS.initialDisplacement.min)
      .max(SPRING_BOUNDS.initialDisplacement.max),
    initialVelocity: finiteNumber
      .min(SPRING_BOUNDS.initialVelocity.min)
      .max(SPRING_BOUNDS.initialVelocity.max),
    dampingCoefficient: finiteNumber
      .min(SPRING_BOUNDS.dampingCoefficient.min)
      .max(SPRING_BOUNDS.dampingCoefficient.max),
  }),
});

export const tutorContextSnapshotSchema = z.discriminatedUnion("lab", [
  projectileSnapshotSchema,
  pendulumSnapshotSchema,
  springSnapshotSchema,
]);

export const tutorHistoryEntrySchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(TUTOR_LIMITS.maxHistoryMessageChars),
});

export const tutorRequestSchema = z
  .object({
    question: z
      .string()
      .trim()
      .min(1, "Please enter a physics question.")
      .max(TUTOR_LIMITS.maxQuestionChars, "Please keep your question under 1,500 characters."),
    context: tutorContextSnapshotSchema,
    history: z.array(tutorHistoryEntrySchema).max(TUTOR_LIMITS.maxHistoryMessages).default([]),
  })
  .superRefine((data, ctx) => {
    const totalHistoryChars = data.history.reduce((sum, entry) => sum + entry.content.length, 0);
    if (totalHistoryChars > TUTOR_LIMITS.maxTotalHistoryChars) {
      ctx.addIssue({
        code: "custom",
        path: ["history"],
        message: "Conversation history exceeds the maximum allowed size.",
      });
    }
  });

export const tutorEquationSchema = z.object({
  label: z.string().trim().min(1).max(80),
  latex: z.string().trim().min(1).max(260),
});

const rawExperimentChangesSchema = z.object({
  initialVelocity: finiteNumber.optional(),
  launchAngle: finiteNumber.optional(),
  initialHeight: finiteNumber.optional(),
  gravity: finiteNumber.optional(),
  mass: finiteNumber.optional(),
  environmentPreset: gravityPresetSchema.optional(),
  length: finiteNumber.optional(),
  releaseAngle: finiteNumber.optional(),
  initialAngularVelocity: finiteNumber.optional(),
  springConstant: finiteNumber.optional(),
  initialDisplacement: finiteNumber.optional(),
  dampingCoefficient: finiteNumber.optional(),
});

export const rawExperimentProposalSchema = z.object({
  title: z.string().trim().min(1).max(90),
  reason: z.string().trim().min(1).max(260),
  changes: rawExperimentChangesSchema,
});

export const quantityReferenceSchema = z.object({
  source: z.enum(["current", "proposed"]),
  quantity: z.string().trim().min(1).max(40),
});

export const rawTutorModelResponseSchema = z.object({
  answer: z.string().trim().min(1).max(TUTOR_LIMITS.maxAnswerChars),
  equations: z.array(tutorEquationSchema).max(TUTOR_LIMITS.maxEquations).default([]),
  quantityReferences: z.array(quantityReferenceSchema).max(6).default([]),
  experiment: rawExperimentProposalSchema.nullable().default(null),
  followUpQuestions: z.array(z.string().trim().min(1).max(120)).max(TUTOR_LIMITS.maxFollowUps).default([]),
});

export type ParsedTutorRequest = z.infer<typeof tutorRequestSchema>;
export type ParsedRawTutorResponse = z.infer<typeof rawTutorModelResponseSchema>;

/**
 * JSON Schema passed directly to Gemini `responseJsonSchema`.
 * Kept concise and flat for fast, reliable structured output generation.
 */
export const TUTOR_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    answer: {
      type: "string",
      description:
        "Clear, student-friendly explanation grounded in the provided physics state (80-180 words by default). Plain text only, no HTML.",
    },
    equations: {
      type: "array",
      description: "0 to 3 key equations in clean KaTeX LaTeX notation.",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          latex: { type: "string" },
        },
        required: ["label", "latex"],
      },
    },
    quantityReferences: {
      type: "array",
      description:
        "0 to 6 allowlisted physical quantity references to display with canonical SI units computed by the physics engine.",
      items: {
        type: "object",
        properties: {
          source: { type: "string", enum: ["current", "proposed"] },
          quantity: { type: "string" },
        },
        required: ["source", "quantity"],
      },
    },
    experiment: {
      type: ["object", "null"],
      description:
        "Optional single safe parameter experiment to suggest when helpful for understanding. Null if not needed.",
      properties: {
        title: { type: "string" },
        reason: { type: "string" },
        changes: {
          type: "object",
          properties: {
            initialVelocity: { type: "number" },
            launchAngle: { type: "number" },
            initialHeight: { type: "number" },
            gravity: { type: "number" },
            mass: { type: "number" },
            environmentPreset: { type: "string", enum: ["earth", "moon", "mars", "jupiter"] },
            length: { type: "number" },
            releaseAngle: { type: "number" },
            initialAngularVelocity: { type: "number" },
            springConstant: { type: "number" },
            initialDisplacement: { type: "number" },
            dampingCoefficient: { type: "number" },
          },
        },
      },
      required: ["title", "reason", "changes"],
    },
    followUpQuestions: {
      type: "array",
      description: "0 to 3 concise follow-up questions the student might ask next.",
      items: { type: "string" },
    },
  },
  required: ["answer", "equations", "experiment", "followUpQuestions"],
} as const;
