import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import * as z from "zod/v4";
import { ConfigError, env, webSearchProvider } from "../env";
import { generateJson, generateText } from "../ai/llm";
import { addUsage, claude, FALLBACK, MODEL, type UsageTally } from "../ai/claude";
import type { SourceRegistry } from "./sources";

/**
 * Search-provider abstraction. A provider takes a research brief and returns
 * research notes in which every factual statement carries [S#] markers that
 * point into the shared SourceRegistry. Providers can be swapped via the
 * SEARCH_PROVIDER environment variable without touching the pipeline.
 */
export interface ResearchBrief {
  system: string;
  prompt: string;
  maxSearches: number;
  maxFetches: number;
  effort: "low" | "medium" | "high";
}

export interface SearchProvider {
  name: string;
  research(brief: ResearchBrief, registry: SourceRegistry, usage: UsageTally): Promise<string>;
}

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Converts a Claude response (text + citations + tool results) into cited notes. */
export function harvest(content: any[], registry: SourceRegistry): string {
  let out = "";
  for (const block of content) {
    if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const r of block.content) if (r.type === "web_search_result") registry.add(r.url, r.title, r.page_age);
    } else if (block.type === "web_fetch_tool_result" && block.content?.type === "web_fetch_result") {
      registry.add(block.content.url, block.content.content?.title ?? null);
    } else if (block.type === "text") {
      const markers = new Set<string>();
      for (const c of block.citations ?? []) {
        const url = c.url ?? c.source ?? null;
        if (!url) continue;
        const s = registry.add(url, c.title ?? null);
        if (s) markers.add(s.id);
      }
      out += block.text + (markers.size ? ` [${[...markers].join("][")}]` : "");
    }
  }
  return out.trim();
}

class ClaudeWebSearchProvider implements SearchProvider {
  name = "claude-web-search";
  async research(brief: ResearchBrief, registry: SourceRegistry, usage: UsageTally) {
    const client = claude();
    const tools: any[] = [
      { type: "web_search_20260318", name: "web_search", max_uses: brief.maxSearches },
      { type: "web_fetch_20260318", name: "web_fetch", max_uses: brief.maxFetches, citations: { enabled: true }, max_content_tokens: 12000 },
    ];
    const messages: any[] = [{ role: "user", content: brief.prompt }];
    let notes = "";
    let container: string | undefined;
    for (let turn = 0; turn < 6; turn++) {
      const stream = client.beta.messages.stream({
        model: MODEL(),
        max_tokens: 32000,
        system: brief.system,
        messages,
        tools,
        output_config: { effort: brief.effort },
        ...(container ? { container } : {}),
        ...FALLBACK,
      } as any);
      const msg: any = await stream.finalMessage();
      addUsage(usage, msg.usage);
      if (msg.container?.id) container = msg.container.id;
      if (msg.stop_reason === "refusal") throw new Error("The AI model declined this research request.");
      notes += (notes ? "\n\n" : "") + harvest(msg.content, registry);
      if (msg.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: msg.content });
    }
    return notes;
  }
}

/** Tavily search: returns results with page content, registered as sources. Free plan: 1,000 credits a month. */
export async function tavilySearch(query: string, registry: SourceRegistry, usage: UsageTally, opts: { advanced?: boolean; maxResults?: number; chars?: number } = {}): Promise<string[]> {
  if (!env.tavilyKey) throw new ConfigError({ key: "TAVILY_API_KEY", message: "Web search is not configured.", where: "Free key at app.tavily.com; add TAVILY_API_KEY in Vercel → Environment Variables." });
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.tavilyKey}` },
    body: JSON.stringify({ query, search_depth: opts.advanced ? "advanced" : "basic", max_results: opts.maxResults ?? 5, include_raw_content: true }),
    signal: AbortSignal.timeout(30_000),
  });
  usage.webSearches += opts.advanced ? 2 : 1; // Tavily credits
  if (res.status === 401 || res.status === 403) throw new ConfigError({ key: "TAVILY_API_KEY", message: "The Tavily key was rejected.", where: "Check TAVILY_API_KEY at app.tavily.com." });
  if (res.status === 429 || res.status === 432 || res.status === 433) throw new Error("The free web-search allowance (Tavily) is used up or rate-limited. Try again later or next month.");
  if (!res.ok) return [];
  const data: any = await res.json();
  const out: string[] = [];
  for (const r of data.results ?? []) {
    const s = registry.add(r.url, r.title, r.published_date ?? null);
    if (s) out.push(`[${s.id}] ${r.title}\n${r.url}\n${String(r.raw_content || r.content || "").replace(/\s+/g, " ").slice(0, opts.chars ?? 5000)}`);
  }
  return out;
}

/** Free path: Tavily for retrieval (page content, not just snippets), the active model for planning and cited notes. */
class TavilyProvider implements SearchProvider {
  name = "tavily";
  async research(brief: ResearchBrief, registry: SourceRegistry, usage: UsageTally) {
    const n = Math.min(brief.maxSearches, 5);
    let queries: string[] = [];
    try {
      const plan = await generateJson(z.object({ queries: z.array(z.string()) }), {
        system: "You plan web searches for fashion research. Return precise search queries only.",
        prompt: `${brief.prompt}\n\nReturn ${n} precise web search queries (designer full name plus topic; include official site, interviews, runway reviews, museum records where relevant).`,
        maxTokens: 1500,
        effort: "low",
        usage,
      });
      queries = plan.queries;
    } catch {
      queries = [brief.prompt.split("\n")[0].slice(0, 200)];
    }
    const extracts: string[] = [];
    for (const q of queries.slice(0, n)) extracts.push(...(await tavilySearch(q, registry, usage, { maxResults: 4 }))); // basic search = 1 free credit
    if (!extracts.length) return "No sources could be retrieved for this brief.";
    return generateText({
      system: brief.system,
      prompt: `${brief.prompt}\n\nUse ONLY the retrieved sources below. After every factual statement add the matching marker such as [S3]. Do not use any other knowledge.\n\n${extracts.join("\n\n---\n\n").slice(0, 120_000)}`,
      maxTokens: 12000,
      effort: brief.effort,
      usage,
    });
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export function searchProvider(): SearchProvider {
  return webSearchProvider() === "claude" ? new ClaudeWebSearchProvider() : new TavilyProvider();
}

export type { Anthropic };
