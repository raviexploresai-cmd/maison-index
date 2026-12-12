import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { env } from "../env";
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

/** Alternative: Tavily for retrieval, Claude for note-taking over retrieved page content. */
class TavilyProvider implements SearchProvider {
  name = "tavily";
  async research(brief: ResearchBrief, registry: SourceRegistry, usage: UsageTally) {
    const client = claude();
    const planner: any = await client.messages.create({
      model: MODEL(),
      max_tokens: 2000,
      output_config: { effort: "low" },
      messages: [{ role: "user", content: `${brief.prompt}\n\nReturn only a JSON array of ${Math.min(brief.maxSearches, 8)} precise web search queries that would answer this brief.` }],
    } as any);
    addUsage(usage, planner.usage);
    const text = planner.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    let queries: string[] = [];
    try {
      queries = JSON.parse(text.slice(text.indexOf("["), text.lastIndexOf("]") + 1));
    } catch {
      queries = [brief.prompt.slice(0, 200)];
    }
    const extracts: string[] = [];
    for (const q of queries.slice(0, brief.maxSearches)) {
      const res = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.tavilyKey}` },
        body: JSON.stringify({ query: q, search_depth: "advanced", max_results: 5, include_raw_content: true }),
      });
      usage.webSearches += 1;
      if (!res.ok) continue;
      const data: any = await res.json();
      for (const r of data.results ?? []) {
        const s = registry.add(r.url, r.title, r.published_date ?? null);
        if (s) extracts.push(`[${s.id}] ${r.title}\n${r.url}\n${String(r.raw_content ?? r.content ?? "").slice(0, 6000)}`);
      }
    }
    const writer: any = await client.messages
      .stream({
        model: MODEL(),
        max_tokens: 24000,
        system: brief.system,
        output_config: { effort: brief.effort },
        messages: [{ role: "user", content: `${brief.prompt}\n\nUse ONLY the retrieved sources below. After every factual statement add the matching marker such as [S3].\n\n${extracts.join("\n\n---\n\n")}` }],
      } as any)
      .finalMessage();
    addUsage(usage, writer.usage);
    return writer.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n");
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export function searchProvider(): SearchProvider {
  return env.searchProvider === "tavily" && env.tavilyKey ? new TavilyProvider() : new ClaudeWebSearchProvider();
}

export type { Anthropic };
