import "server-only";
import { ApiError as GeminiApiError } from "@google/genai";
import Anthropic from "@anthropic-ai/sdk";
import { ConfigError, env, hasClaude } from "../env";

let client: Anthropic | null = null;

export function claude(): Anthropic {
  if (!hasClaude())
    throw new ConfigError({
      key: "ANTHROPIC_API_KEY",
      message: "AI research is not configured: the ANTHROPIC_API_KEY environment variable is missing.",
      where: "Create a key at console.anthropic.com → API Keys and add it as ANTHROPIC_API_KEY in your hosting environment.",
    });
  if (!client) client = new Anthropic({ apiKey: env.anthropicKey, maxRetries: 2, timeout: 280_000 });
  return client;
}

export const MODEL = () => env.anthropicModel;

/** Server-side refusal fallback (routes declined requests to a fallback model by category). */
export const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
} as const;

export interface UsageTally {
  inputTokens: number;
  outputTokens: number;
  webSearches: number;
  webFetches: number;
}

export const emptyUsage = (): UsageTally => ({ inputTokens: 0, outputTokens: 0, webSearches: 0, webFetches: 0 });

/* eslint-disable @typescript-eslint/no-explicit-any */
export function addUsage(t: UsageTally, usage: any) {
  if (!usage) return;
  t.inputTokens += (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);
  t.outputTokens += usage.output_tokens ?? 0;
  t.webSearches += usage.server_tool_use?.web_search_requests ?? 0;
  t.webFetches += usage.server_tool_use?.web_fetch_requests ?? 0;
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Turns SDK / config errors into a short, user-safe message. */
export function describeAiError(e: unknown): { message: string; config?: boolean; retryable?: boolean } {
  if (e instanceof ConfigError) return { message: e.message, config: true };
  if (e instanceof GeminiApiError) {
    if (e.status === 400 && /api key/i.test(e.message)) return { message: "The Gemini API key was rejected. Check GEMINI_API_KEY.", config: true };
    if (e.status === 401 || e.status === 403) return { message: "The Gemini API key was rejected or lacks access. Check GEMINI_API_KEY and GEMINI_MODEL.", config: true };
    if (e.status === 429) return { message: "The free Gemini quota is used up for now (requests per minute or per day). Please retry later.", retryable: true };
    if (e.status === 404) return { message: "The Gemini model was not found. Check GEMINI_MODEL.", config: true };
    return { message: `Gemini error (${e.status}). Please retry.`, retryable: true };
  }
  if (e instanceof Anthropic.AuthenticationError) return { message: "The Claude API key was rejected. Check ANTHROPIC_API_KEY.", config: true };
  if (e instanceof Anthropic.PermissionDeniedError) return { message: "The Claude API key does not have access to this model or to web search. Enable web search in the Claude Console (Settings → Privacy / Tools).", config: true };
  if (e instanceof Anthropic.RateLimitError) return { message: "The AI provider is rate-limiting requests. Please retry in a minute.", retryable: true };
  if (e instanceof Anthropic.BadRequestError) return { message: `The AI request was rejected: ${e.message}` };
  if (e instanceof Anthropic.APIConnectionTimeoutError) return { message: "The AI request timed out. You can retry; completed stages are kept.", retryable: true };
  if (e instanceof Anthropic.APIError) return { message: `AI provider error (${e.status ?? "network"}). Please retry.`, retryable: true };
  return { message: e instanceof Error ? e.message : "Unknown error" };
}
