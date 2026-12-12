import { afterEach, describe, expect, it, vi } from "vitest";

const calls: unknown[] = [];
let replies: string[] = [];
vi.mock("@google/genai", () => {
  class ApiError extends Error {
    status: number;
    constructor(o: { message: string; status: number }) { super(o.message); this.status = o.status; }
  }
  class GoogleGenAI {
    models = {
      generateContent: async (p: unknown) => {
        calls.push(p);
        return { text: replies.shift() ?? "", usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 }, candidates: [{ finishReason: "STOP" }] };
      },
    };
  }
  return { ApiError, GoogleGenAI };
});

import { emptyUsage } from "@/lib/ai/claude";
import { activeModel, generateJson } from "@/lib/ai/llm";
import { env } from "@/lib/env";
import { identify } from "@/lib/research/pipeline";
import { IdentifySchema } from "@/lib/research/schema";

const saved = { ...env };
afterEach(() => { Object.assign(env, saved); vi.unstubAllGlobals(); calls.length = 0; });

describe("Gemini path (mocked API)", () => {
  it("returns schema-valid JSON and repairs an invalid first reply", async () => {
    Object.assign(env, { anthropicKey: "", geminiKey: "g", aiProvider: "auto" });
    expect(activeModel()).toBe(env.geminiModel);
    replies = ['{"outcome":"single"}', '{"outcome":"single","candidates":[],"explanation":"ok"}'];
    const usage = emptyUsage();
    const r = await generateJson(IdentifySchema, { system: "s", prompt: "p", usage });
    expect(r.outcome).toBe("single");
    expect(calls).toHaveLength(2);
    expect(usage.inputTokens).toBe(20);
  });

  it("identify() uses Tavily results as notes and classifies with Gemini", async () => {
    Object.assign(env, { anthropicKey: "", geminiKey: "g", tavilyKey: "t", aiProvider: "auto", searchProvider: "auto" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ results: [{ url: "https://www.dior.com/en/news/anderson", title: "Dior appoints Jonathan Anderson", content: "Dior announced..." }] }), { status: 200 })));
    replies = [JSON.stringify({ outcome: "single", candidates: [{ name: "Jonathan Anderson", description: "Northern Irish designer", disambiguator: "Dior creative director", isFashionDesigner: true, confidence: "high" }], explanation: "One designer." })];
    const r = await identify("Jonathan Anderson", emptyUsage());
    expect(r.outcome).toBe("single");
    expect(r.sources[0].url).toContain("dior.com");
    expect(r.notes).toContain("[S1] Dior appoints Jonathan Anderson");
  });
});
