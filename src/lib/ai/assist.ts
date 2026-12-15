import "server-only";
import { webSearchProvider } from "../env";
import { harvest, tavilySearch } from "../research/providers";
import { SourceRegistry } from "../research/sources";
import type { Source } from "../types";
import {
  addUsage,
  claude,
  emptyUsage,
  FALLBACK,
  MODEL,
  type UsageTally,
} from "./claude";
import { generateText } from "./llm";

export interface AssistTurn {
  role: "user" | "assistant";
  content: string;
}

/**
 * One grounded answer: archive context first, optional live web search, with
 * every [S#] marker checked against sources actually supplied or retrieved.
 */
export async function groundedAnswer(opts: {
  system: string;
  history: AssistTurn[];
  question: string;
  archive: { source: Source; note?: string }[];
  archiveText: string;
  maxSearches: number;
  maxTokens?: number;
}): Promise<{
  text: string;
  sources: Source[];
  usage: UsageTally;
  usedWeb: boolean;
}> {
  const today = new Date().toISOString().slice(0, 10);
  const registry = new SourceRegistry(today);
  const archiveIds: string[] = [];
  const idMap = new Map<string, string>();
  for (const a of opts.archive) {
    const s = registry.add(a.source.url, a.source.title, a.source.publishedAt);
    if (s) {
      s.publisher = a.source.publisher || s.publisher;
      s.type = a.source.type;
      idMap.set(a.source.id, s.id);
      archiveIds.push(`${s.id} | ${s.publisher} | ${s.title} | ${s.url}`);
    }
  }
  // Archive text marks sources as {seedId}; convert to the registry ids the model will cite.
  const archiveText = opts.archiveText.replace(/\{([^}]+)\}/g, (_m, id) =>
    idMap.has(id) ? `[${idMap.get(id)}]` : "",
  );
  const usage = emptyUsage();
  let text = "";
  let usedWeb = false;
  const web = webSearchProvider();
  if (web !== "claude") {
    // Free path (Gemini + optional Tavily): fetch web extracts first, then answer from them.
    let webText = "";
    if (opts.maxSearches > 0 && web === "tavily") {
      try {
        const hits = await tavilySearch(
          opts.question.slice(0, 380),
          registry,
          usage,
          { maxResults: 5, chars: 2500 },
        );
        webText = hits.join("\n\n");
        usedWeb = hits.length > 0;
      } catch {
        webText = "";
      }
    }
    const history = opts.history
      .slice(-8)
      .map(
        (t) =>
          `${t.role === "user" ? "User" : "Assistant"}: ${t.content.slice(0, 4000)}`,
      )
      .join("\n\n");
    text = await generateText({
      system: `${opts.system}\nToday's date is ${today}. Cite only with the [S#] ids given below, placed right after the statement they support. If neither the archive nor the web results answer something, say that reliable information was not found.`,
      maxTokens: opts.maxTokens ?? 8000,
      effort: "medium",
      usage,
      prompt: `${history ? `CONVERSATION SO FAR:\n${history}\n\n` : ""}ATELIER ATLAS ARCHIVE CONTEXT (curated, verified register; cite as [S#]):
${archiveText || "(no matching archive records)"}

ARCHIVE SOURCES:
${archiveIds.join("\n") || "(none)"}

WEB RESULTS (cite as [S#]):
${webText || "(web search not used)"}

QUESTION:
${opts.question}`,
    });
  } else {
    const client = claude();
    /* eslint-disable @typescript-eslint/no-explicit-any */
    const tools: any[] =
      opts.maxSearches > 0
        ? [
            {
              type: "web_search_20260318",
              name: "web_search",
              max_uses: opts.maxSearches,
            },
          ]
        : [];
    const messages: any[] = [
      ...opts.history
        .slice(-8)
        .map((t) => ({ role: t.role, content: t.content.slice(0, 6000) })),
      {
        role: "user",
        content: `ATELIER ATLAS ARCHIVE CONTEXT (curated, verified register; cite as [S#]):
${archiveText || "(no matching archive records)"}

ARCHIVE SOURCES:
${archiveIds.join("\n") || "(none)"}

QUESTION:
${opts.question}`,
      },
    ];
    let container: string | undefined;
    for (let turn = 0; turn < 4; turn++) {
      const stream = client.beta.messages.stream({
        model: MODEL(),
        max_tokens: opts.maxTokens ?? 8000,
        system: `${opts.system}\nToday's date is ${today}.`,
        messages,
        ...(tools.length ? { tools } : {}),
        output_config: { effort: "medium" },
        ...(container ? { container } : {}),
        ...FALLBACK,
      } as any);
      const msg: any = await stream.finalMessage();
      addUsage(usage, msg.usage);
      if (msg.container?.id) container = msg.container.id;
      if (msg.stop_reason === "refusal")
        throw new Error("The AI model declined to answer this question.");
      if (msg.content.some((b: any) => b.type === "web_search_tool_result"))
        usedWeb = true;
      text += harvest(msg.content, registry);
      if (msg.stop_reason !== "pause_turn") break;
      messages.push({ role: "assistant", content: msg.content });
    }
  }
  /* eslint-enable @typescript-eslint/no-explicit-any */
  // Remove any marker that does not point at a supplied or retrieved source.
  const all = registry.all();
  const valid = new Set(all.map((s) => s.id));
  text = text.replace(/\[(S\d+)\]/g, (m, id) => (valid.has(id) ? m : ""));
  const used = new Set(
    Array.from(text.matchAll(/\[(S\d+)\]/g)).map((m) => m[1]),
  );
  return {
    text: text.trim(),
    sources: all.filter((s) => used.has(s.id)),
    usage,
    usedWeb,
  };
}
