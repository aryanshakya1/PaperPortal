import { z } from "zod";
import type { RawDiagramRecognition } from "@/lib/recognition/types";

const measurementSchema = z
  .object({
    value: z.number().finite().nullable(),
    unit: z.string().max(32).nullable(),
    status: z.enum(["detected", "inferred", "missing", "uncertain"]),
    evidence: z.string().max(180).nullable(),
  })
  .strict()
  .superRefine((m, ctx) => {
    if (m.status === "missing" && m.value !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Missing measurements must have a null value.",
      });
    }
    if (m.status === "detected" && m.value === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Detected measurements must include a numerical value.",
      });
    }
  });

export const rawDiagramRecognitionSchema = z
  .object({
    classification: z.enum([
      "projectile",
      "elevated_projectile",
      "horizontal_launch",
      "vertical_launch",
      "free_fall",
      "simple_pendulum",
      "spring_mass",
      "unsupported",
      "unrelated",
      "ambiguous",
    ]),
    parameters: z
      .object({
        initialVelocity: measurementSchema,
        launchAngle: measurementSchema,
        initialHeight: measurementSchema,
        gravity: measurementSchema,
        mass: measurementSchema,
        length: measurementSchema.optional(),
        springConstant: measurementSchema.optional(),
        initialDisplacement: measurementSchema.optional(),
        dampingCoefficient: measurementSchema.optional(),
      })
      .strict(),
    environment: z.enum(["earth", "moon", "mars", "jupiter", "unknown"]),
    warnings: z.array(z.string().max(240)).max(8),
    summary: z.string().max(320),
  })
  .strict();

export function parseRawDiagramRecognition(payload: unknown): RawDiagramRecognition {
  return rawDiagramRecognitionSchema.parse(payload);
}

/**
 * JSON Schema subset passed to Gemini `responseJsonSchema` for structured output.
 */
const measurementJsonSchema = {
  type: "object",
  properties: {
    value: { type: "number", nullable: true },
    unit: { type: "string", nullable: true },
    status: {
      type: "string",
      enum: ["detected", "inferred", "missing", "uncertain"],
    },
    evidence: { type: "string", nullable: true },
  },
  required: ["value", "unit", "status", "evidence"],
} as const;

export const GEMINI_RESPONSE_JSON_SCHEMA = {
  type: "object",
  properties: {
    classification: {
      type: "string",
      enum: [
        "projectile",
        "elevated_projectile",
        "horizontal_launch",
        "vertical_launch",
        "free_fall",
        "simple_pendulum",
        "spring_mass",
        "unsupported",
        "unrelated",
        "ambiguous",
      ],
    },
    parameters: {
      type: "object",
      properties: {
        initialVelocity: measurementJsonSchema,
        launchAngle: measurementJsonSchema,
        initialHeight: measurementJsonSchema,
        gravity: measurementJsonSchema,
        mass: measurementJsonSchema,
        length: measurementJsonSchema,
        springConstant: measurementJsonSchema,
        initialDisplacement: measurementJsonSchema,
        dampingCoefficient: measurementJsonSchema,
      },
      required: [
        "initialVelocity",
        "launchAngle",
        "initialHeight",
        "gravity",
        "mass",
        "length",
        "springConstant",
        "initialDisplacement",
        "dampingCoefficient",
      ],
    },
    environment: {
      type: "string",
      enum: ["earth", "moon", "mars", "jupiter", "unknown"],
    },
    warnings: {
      type: "array",
      items: { type: "string" },
    },
    summary: { type: "string" },
  },
  required: ["classification", "parameters", "environment", "warnings", "summary"],
} as const;
