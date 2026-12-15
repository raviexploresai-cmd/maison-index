import { afterEach, describe, expect, it, vi } from "vitest";
import * as z from "zod/v4";
import { emptyUsage } from "@/lib/ai/claude";
import { parseJsonLoose } from "@/lib/ai/llm";
import { aiProvider, canResearch, configIssues, env, hasAI, webSearchProvider } from "@/lib/env";
import { tavilySearch } from "@/lib/research/providers";
import { IdentifySchema, SynthesisSchema } from "@/lib/research/schema";
import { SourceRegistry } from "@/lib/research/sources";

const saved = { ...env };
afterEach(() => {
  Object.assign(env, saved);
  vi.unstubAllGlobals();
});
const set = (o: Partial<typeof env>) => Object.assign(env, { anthropicKey: "", geminiKey: "", tavilyKey: "", aiProvider: "auto", searchProvider: "auto" }, o);

describe("free AI provider selection", () => {
  it("uses free Gemini + Tavily when no Claude key is set", () => {
    set({ geminiKey: "g", tavilyKey: "t" });
    expect(aiProvider()).toBe("gemini");
    expect(webSearchProvider()).toBe("tavily");
    expect(canResearch()).toBe(true);
  });
  it("keeps Claude as an optional upgrade with its own search", () => {
    set({ anthropicKey: "a", geminiKey: "g" });
    expect(aiProvider()).toBe("claude");
    expect(webSearchProvider()).toBe("claude");
  });
  it("AI_PROVIDER=gemini forces the free model even with a Claude key", () => {
    set({ anthropicKey: "a", geminiKey: "g", tavilyKey: "t", aiProvider: "gemini" });
    expect(aiProvider()).toBe("gemini");
    expect(webSearchProvider()).toBe("tavily");
  });
  it("Gemini without Tavily: assistant works, research reports the missing free search key", () => {
    set({ geminiKey: "g" });
    expect(hasAI()).toBe(true);
    expect(canResearch()).toBe(false);
    expect(configIssues().map((i) => i.key)).toContain("TAVILY_API_KEY");
  });
  it("no keys: asks for the free Gemini key first", () => {
    set({});
    expect(aiProvider()).toBeNull();
    expect(configIssues()[0].key).toBe("GEMINI_API_KEY");
  });
});

describe("Gemini JSON handling", () => {
  it("parses fenced or chatty JSON replies", () => {
    expect(parseJsonLoose('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseJsonLoose('Here it is: {"a":{"b":2}} done')).toEqual({ a: { b: 2 } });
    expect(() => parseJsonLoose("no json")).toThrow();
  });
  it("research schemas convert to JSON Schema for Gemini structured output", () => {
    for (const s of [IdentifySchema, SynthesisSchema]) {
      const j = z.toJSONSchema(s, { target: "draft-2020-12" }) as { type?: string };
      expect(j.type).toBe("object");
    }
  });
});

describe("Tavily free web search", () => {
  it("registers each result as a numbered source and counts credits", async () => {
    set({ tavilyKey: "t" });
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ results: [{ url: "https://www.lvmh.com/news/x", title: "LVMH announces", raw_content: "Full   text of the announcement." }, { url: "https://www.vogue.com/article/y", title: "Review", content: "Snippet" }] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const reg = new SourceRegistry("2026-12-12");
    const usage = emptyUsage();
    const out = await tavilySearch("Jonathan Anderson Dior", reg, usage);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatch(/^\[S1\] LVMH announces\nhttps:\/\/www\.lvmh\.com\/news\/x\nFull text/);
    expect(reg.all().map((s) => s.id)).toEqual(["S1", "S2"]);
    expect(usage.webSearches).toBe(1);
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.search_depth).toBe("basic");
  });
  it("explains when the free allowance is used up", async () => {
    set({ tavilyKey: "t" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 432 })));
    await expect(tavilySearch("x", new SourceRegistry("2026-12-12"), emptyUsage())).rejects.toThrow(/allowance/);
  });
});

import { normalizeSupabaseUrl } from "@/lib/supabase/url";
describe("Supabase URL normalisation", () => {
  it("accepts the common pasted forms", () => {
    const want = "https://abcdefgh.supabase.co";
    for (const v of ["https://abcdefgh.supabase.co", "https://abcdefgh.supabase.co/", "https://abcdefgh.supabase.co/rest/v1/", "https://abcdefgh.supabase.co/auth/v1", " abcdefgh.supabase.co ", '"https://abcdefgh.supabase.co"', "https://supabase.com/dashboard/project/abcdefgh/settings/api"])
      expect(normalizeSupabaseUrl(v)).toBe(want);
    expect(normalizeSupabaseUrl("")).toBe("");
    expect(normalizeSupabaseUrl("http://localhost:54321/")).toBe("http://localhost:54321");
  });
});
