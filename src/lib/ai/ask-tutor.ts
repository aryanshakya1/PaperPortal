import crypto from "node:crypto";
import { getGeminiClient, getGeminiConfig } from "@/lib/ai/gemini";
import { reconstructServerPhysicsContext } from "@/lib/tutor/context";
import { TutorServiceError, mapTutorProviderError } from "@/lib/tutor/errors";
import { validateAndBuildExperimentAction } from "@/lib/tutor/experiment-actions";
import { TUTOR_SYSTEM_INSTRUCTION, buildTutorUserPrompt } from "@/lib/tutor/prompt";
import {
  TUTOR_LIMITS,
  TUTOR_RESPONSE_JSON_SCHEMA,
  rawTutorModelResponseSchema,
  type ParsedTutorRequest,
} from "@/lib/tutor/schemas";
import type { TutorAnswerPayload } from "@/lib/tutor/types";

export interface TutorDiagnostics {
  readonly providerMs: number;
  readonly validationMs: number;
  readonly lab: string;
  readonly hasExperiment: boolean;
}

export interface AskTutorResult {
  readonly answer: TutorAnswerPayload;
  readonly diagnostics: TutorDiagnostics;
}

function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  return trimmed;
}

/**
 * Answers a student physics question using Gemini grounded in server-side
 * deterministic physics state. Reuses the configured Gemini API key and model.
 */
export async function askTutorWithDiagnostics(
  request: ParsedTutorRequest,
  signal?: AbortSignal
): Promise<AskTutorResult> {
  let apiKey: string;
  let model: string;
  try {
    const config = getGeminiConfig();
    apiKey = config.apiKey;
    model = config.model;
  } catch {
    throw new TutorServiceError({
      status: 503,
      code: "NOT_CONFIGURED",
      message:
        "The AI tutor is not configured on this server yet. You can still explore the interactive simulations.",
      retryable: false,
    });
  }

  const physicsContext = reconstructServerPhysicsContext(request.context);
  const promptText = buildTutorUserPrompt({
    question: request.question,
    physicsContext,
    history: request.history,
  });

  const ai = getGeminiClient(apiKey);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TUTOR_LIMITS.providerTimeoutMs);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new TutorServiceError({
        status: 499,
        code: "ABORTED",
        message: "Request was cancelled.",
        retryable: true,
      });
    }
    signal.addEventListener("abort", forwardAbort, { once: true });
  }

  const providerStart = Date.now();
  let rawText: string | undefined;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [{ text: promptText }],
        },
      ],
      config: {
        systemInstruction: TUTOR_SYSTEM_INSTRUCTION,
        temperature: 0.2,
        maxOutputTokens: TUTOR_LIMITS.maxOutputTokens,
        responseMimeType: "application/json",
        responseJsonSchema: TUTOR_RESPONSE_JSON_SCHEMA,
        thinkingConfig: { thinkingBudget: 0 },
        abortSignal: controller.signal,
        httpOptions: {
          timeout: TUTOR_LIMITS.providerTimeoutMs,
          retryOptions: { attempts: 1 },
        },
      },
    });
    rawText = response.text;
  } catch (err) {
    if (signal?.aborted) {
      throw new TutorServiceError({
        status: 499,
        code: "ABORTED",
        message: "Request was cancelled.",
        retryable: true,
      });
    }
    throw mapTutorProviderError(err);
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener("abort", forwardAbort);
    }
  }

  const providerMs = Date.now() - providerStart;
  const validationStart = Date.now();

  if (!rawText || !rawText.trim()) {
    throw new TutorServiceError({
      status: 502,
      code: "EMPTY_RESPONSE",
      message: "The AI tutor returned an empty answer. Please try again.",
      retryable: true,
    });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(stripJsonFence(rawText));
  } catch {
    throw new TutorServiceError({
      status: 502,
      code: "MALFORMED_RESPONSE",
      message: "The AI tutor returned an unexpected format. Please try again.",
      retryable: true,
    });
  }

  const parsedModel = rawTutorModelResponseSchema.safeParse(parsedJson);
  if (!parsedModel.success) {
    throw new TutorServiceError({
      status: 502,
      code: "INVALID_RESPONSE",
      message: "The AI tutor response could not be verified. Please try again.",
      retryable: true,
    });
  }

  const validatedExperiment = validateAndBuildExperimentAction(
    parsedModel.data.experiment,
    request.context,
    `exp-${crypto.randomUUID().slice(0, 8)}`
  );

  const validationMs = Date.now() - validationStart;

  return {
    answer: {
      answer: parsedModel.data.answer,
      equations: parsedModel.data.equations,
      experiment: validatedExperiment,
      followUpQuestions: parsedModel.data.followUpQuestions,
    },
    diagnostics: {
      providerMs,
      validationMs,
      lab: request.context.lab,
      hasExperiment: validatedExperiment !== null,
    },
  };
}
