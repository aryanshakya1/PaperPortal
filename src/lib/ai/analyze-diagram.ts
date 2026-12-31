import { normalizeDiagramRecognition } from "@/lib/recognition/normalize";
import type { NormalizedRecognition } from "@/lib/recognition/types";
import { DiagramAnalysisError, mapProviderError } from "./errors";
import { getGeminiClient, getGeminiConfig } from "./gemini";
import { DIAGRAM_ANALYSIS_SYSTEM_PROMPT } from "./prompts";
import { GEMINI_RESPONSE_JSON_SCHEMA, parseRawDiagramRecognition } from "./schemas";

const ANALYSIS_TIMEOUT_MS = 35_000;
const MAX_OUTPUT_TOKENS = 1536;

export interface AnalyzeDiagramInput {
  readonly imageBytes: Uint8Array;
  readonly mimeType: "image/jpeg";
}

export type GenerateDiagramTextFn = (
  input: AnalyzeDiagramInput,
  signal: AbortSignal
) => Promise<string>;

async function callGeminiProvider(
  input: AnalyzeDiagramInput,
  signal: AbortSignal
): Promise<string> {
  const { apiKey, model } = getGeminiConfig();
  const client = getGeminiClient(apiKey);
  const base64Image = Buffer.from(input.imageBytes).toString("base64");

  const response = await client.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: input.mimeType,
              data: base64Image,
            },
          },
          {
            text: "Inspect this physics diagram image and return the extracted experiment parameters as JSON.",
          },
        ],
      },
    ],
    config: {
      systemInstruction: DIAGRAM_ANALYSIS_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseJsonSchema: GEMINI_RESPONSE_JSON_SCHEMA,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      temperature: 0.1,
      thinkingConfig: {
        thinkingBudget: 0,
      },
      abortSignal: signal,
    },
  });

  const text = response.text;
  if (typeof text !== "string" || text.trim() === "") {
    throw new DiagramAnalysisError({
      status: 502,
      code: "INVALID_AI_RESPONSE",
      message: "The recognition service returned an empty response. Please try again.",
      retryable: true,
    });
  }

  return text;
}

/**
 * Analyzes a validated prepared diagram JPEG via Gemini (or an injected provider in tests),
 * validates the structured JSON output with Zod, and normalizes into SI units with provenance.
 */
export async function analyzeDiagram(
  input: AnalyzeDiagramInput,
  generateText: GenerateDiagramTextFn = callGeminiProvider,
  timeoutMs: number = ANALYSIS_TIMEOUT_MS
): Promise<NormalizedRecognition> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort(new DOMException("Analysis timed out", "AbortError"));
  }, timeoutMs);

  let rawText: string;
  try {
    rawText = await generateText(input, controller.signal);
  } catch (err) {
    if (controller.signal.aborted) {
      throw new DiagramAnalysisError({
        status: 504,
        code: "TIMEOUT",
        message: "Analysis took too long and timed out. Please try again.",
        retryable: true,
      });
    }
    throw mapProviderError(err);
  } finally {
    clearTimeout(timeoutHandle);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new DiagramAnalysisError({
      status: 502,
      code: "INVALID_AI_RESPONSE",
      message: "Could not read the recognition output. Please try again.",
      retryable: true,
    });
  }

  try {
    const validated = parseRawDiagramRecognition(parsedJson);
    return normalizeDiagramRecognition(validated);
  } catch {
    throw new DiagramAnalysisError({
      status: 502,
      code: "INVALID_AI_RESPONSE",
      message: "The recognition output did not match the expected scientific format. Please try again.",
      retryable: true,
    });
  }
}
