import "server-only";
import { ApiError, GoogleGenAI } from "@google/genai";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import * as z from "zod/v4";
import { aiProvider, ConfigError, env } from "../env";
import { addUsage, claude, FALLBACK, MODEL, type UsageTally } from "./claude";

/**
 * Provider-neutral text and JSON generation.
 * - Claude (paid, optional): ANTHROPIC_API_KEY.
 * - Gemini (free tier): GEMINI_API_KEY. Used automatically when no Claude key is set.
 * Web search is handled separately (Claude's built-in tool, or Tavily for Gemini).
 */

export type Effort = "low" | "medium" | "high";

export function activeModel(): string {
  const p = aiProvider();
  return p === "claude" ? MODEL() : p === "gemini" ? env.geminiModel : "none";
}

function requireProvider() {
  const p = aiProvider();
  if (!p)
    throw new ConfigError({
      key: "GEMINI_API_KEY",
      message: "AI is not configured: add a free GEMINI_API_KEY (or a paid ANTHROPIC_API_KEY).",
      where: "Free key: aistudio.google.com → Get API key. Add it in Vercel → Settings → Environment Variables.",
    });
  return p;
}

let gemini: GoogleGenAI | null = null;
const geminiClient = () => (gemini ??= new GoogleGenAI({ apiKey: env.geminiKey }));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Free-tier Gemini allows only a few requests per minute: wait and retry on 429/503. */
async function geminiCall(params: Parameters<GoogleGenAI["models"]["generateContent"]>[0], usage: UsageTally) {
  let wait = 8000;
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await geminiClient().models.generateContent(params);
      const u = res.usageMetadata;
      usage.inputTokens += u?.promptTokenCount ?? 0;
      usage.outputTokens += (u?.candidatesTokenCount ?? 0) + (u?.thoughtsTokenCount ?? 0);
      const reason = res.candidates?.[0]?.finishReason;
      if (reason === "SAFETY" || reason === "RECITATION" || reason === "PROHIBITED_CONTENT" || reason === "BLOCKLIST") throw new Error("The AI model declined to answer this request.");
      if (reason === "MAX_TOKENS" && !res.text) throw new Error("The AI response was too long. Retry, or choose a shorter research mode.");
      return res.text ?? "";
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      if ((status === 429 || status === 503 || status === 500) && attempt < 3) {
        await sleep(wait);
        wait *= 2;
        continue;
      }
      throw e;
    }
  }
}

export async function generateText(opts: { system: string; prompt: string; maxTokens?: number; effort?: Effort; usage: UsageTally }): Promise<string> {
  const p = requireProvider();
  if (p === "claude") {
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const msg: any = await claude()
      .beta.messages.stream({
        model: MODEL(),
        max_tokens: opts.maxTokens ?? 8000,
        system: opts.system,
        output_config: { effort: opts.effort ?? "medium" },
        messages: [{ role: "user", content: opts.prompt }],
        ...FALLBACK,
      } as any)
      .finalMessage();
    addUsage(opts.usage, msg.usage);
    if (msg.stop_reason === "refusal") throw new Error("The AI model declined to answer this request.");
    return msg.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
  }
  return geminiCall({ model: env.geminiModel, contents: opts.prompt, config: { systemInstruction: opts.system, maxOutputTokens: opts.maxTokens ?? 8000 } }, opts.usage);
}

/** Strips code fences and parses the first JSON object in a model reply. */
export function parseJsonLoose(text: string): unknown {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(t);
  } catch {
    const a = t.indexOf("{");
    const b = t.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
    throw new Error("The AI response was not valid JSON.");
  }
}

export async function generateJson<T extends z.ZodType>(schema: T, opts: { system: string; prompt: string; maxTokens?: number; effort?: Effort; usage: UsageTally }): Promise<z.infer<T>> {
  const p = requireProvider();
  if (p === "claude") {
    const msg: any = await claude()
      .messages.stream({
        model: MODEL(),
        max_tokens: opts.maxTokens ?? 16000,
        system: opts.system,
        output_config: { effort: opts.effort ?? "medium", format: zodOutputFormat(schema as any) },
        messages: [{ role: "user", content: opts.prompt }],
      } as any)
      .finalMessage();
    addUsage(opts.usage, msg.usage);
    if (msg.stop_reason === "refusal") throw new Error("The AI model declined to generate this.");
    if (msg.stop_reason === "max_tokens") throw new Error("The result was too long to generate in one pass. Retry, or choose a shorter research mode.");
    return schema.parse(JSON.parse(msg.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("")));
    /* eslint-enable @typescript-eslint/no-explicit-any */
  }
  const jsonSchema = z.toJSONSchema(schema, { target: "draft-2020-12" });
  const base = { model: env.geminiModel, contents: opts.prompt };
  const cfg = { systemInstruction: opts.system, maxOutputTokens: opts.maxTokens ?? 16000, responseMimeType: "application/json" };
  let text: string;
  try {
    text = await geminiCall({ ...base, config: { ...cfg, responseJsonSchema: jsonSchema } }, opts.usage);
  } catch (e) {
    // Very large schemas can be rejected (400); fall back to JSON mode with the schema in the prompt.
    if (!(e instanceof ApiError && e.status === 400)) throw e;
    text = await geminiCall({ ...base, contents: `${opts.prompt}\n\nReturn only JSON matching this JSON Schema:\n${JSON.stringify(jsonSchema)}`, config: cfg }, opts.usage);
  }
  const first = schema.safeParse(parseJsonLoose(text));
  if (first.success) return first.data;
  // One repair pass with the validation errors.
  const repaired = await geminiCall(
    { ...base, contents: `Fix this JSON so it matches the schema. Errors: ${first.error.issues.slice(0, 12).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}\n\nSchema:\n${JSON.stringify(jsonSchema)}\n\nJSON:\n${text}`, config: cfg },
    opts.usage,
  );
  return schema.parse(parseJsonLoose(repaired));
}
