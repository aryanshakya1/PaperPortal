import { GoogleGenAI } from "@google/genai";
import { DiagramAnalysisError } from "./errors";

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

export interface GeminiConfig {
  readonly apiKey: string;
  readonly model: string;
}

/**
 * Reads Gemini configuration lazily at request time from server-only env vars.
 * Never throws during module import or Next.js build.
 */
export function getGeminiConfig(): GeminiConfig {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const model = process.env.GEMINI_MODEL?.trim() ?? "";

  if (!apiKey || !model) {
    throw new DiagramAnalysisError({
      status: 503,
      code: "NOT_CONFIGURED",
      message:
        "Diagram recognition is not configured on this server yet. You can still use the manual laboratory.",
      retryable: false,
    });
  }

  return { apiKey, model };
}

export function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}
