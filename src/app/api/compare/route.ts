import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { groundedAnswer } from "@/lib/ai/assist";
import { describeAiError } from "@/lib/ai/claude";
import { activeModel } from "@/lib/ai/llm";
import { archiveContext } from "@/lib/ai/context";
import { clientKey, getUser } from "@/lib/auth";
import { getCatalogue } from "@/lib/data/catalogue";
import { latestProfile, logError, logUsage } from "@/lib/data/store";
import { configIssues, hasAI, webSearchProvider } from "@/lib/env";
import { checkAssistantAllowed } from "@/lib/research/limits";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const SYSTEM = `You write comparative design analysis for ATELIER ATLAS. Compare the designers using only the archive context and AI study excerpts supplied (cite [S#] markers) and, where needed, web search results.
Structure the answer with these headings, each on its own line starting with "## ": Career paths, Silhouette & construction, Materials & surface, Philosophy & influences, Approach to house codes, Shared ground and key differences.
Separate documented facts (cited) from interpretation (lines beginning "Interpretation:"). Never invent collections, dates, quotations or techniques. If evidence is thin for a heading, say "Reliable information not found."`;

export async function POST(req: Request) {
  const parsed = z.object({ designers: z.array(z.string().max(120)).min(2).max(4) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose two to four designers." }, { status: 400 });
  if (!hasAI()) return NextResponse.json({ error: "AI comparison is not configured on this deployment.", config: configIssues().find((i) => i.key === "GEMINI_API_KEY") }, { status: 503 });
  const user = await getUser();
  const key = await clientKey();
  const blocked = await checkAssistantAllowed({ userId: user?.id, isAdmin: user?.isAdmin, clientKey: key });
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });

  const cat = await getCatalogue();
  const ds = parsed.data.designers.map((s) => cat.designers.find((d) => d.slug === s)).filter((d) => d !== undefined);
  if (ds.length < 2) return NextResponse.json({ error: "Designers not found." }, { status: 404 });
  const ctx = archiveContext(cat, "", { designers: ds.map((d) => d.slug), limit: 4 });
  // Include design-language sections of saved AI studies, with their own sources.
  const extra: string[] = [];
  const extraSources = [];
  for (const d of ds) {
    const p = await latestProfile(d.slug);
    const dl = p?.sections.find((s) => s.key === "design_language");
    if (p && dl) {
      const map = new Map(p.sources.map((s) => [s.id, s]));
      const items = (dl.items ?? []).slice(0, 12).map((it) => `  - ${it.subheading ?? ""} ${it.heading}: ${it.body} ${it.sourceIds.map((id) => (map.has(id) ? `{${p.id}:${id}}` : "")).join("")}`);
      extra.push(`AI STUDY (draft, ${p.researchedAt.slice(0, 10)}) — ${d.name} design language:\n${dl.summary}\n${items.join("\n")}`);
      for (const s of p.sources) extraSources.push({ ...s, id: `${p.id}:${s.id}` });
    }
  }
  try {
    const r = await groundedAnswer({
      system: SYSTEM,
      history: [],
      question: `Compare ${ds.map((d) => d.name).join(", ")}.`,
      archive: [...ctx.sources, ...extraSources].map((source) => ({ source })),
      archiveText: [ctx.text, ...extra].join("\n\n"),
      maxSearches: webSearchProvider() ? 3 : 0,
      maxTokens: 10000,
    });
    await logUsage({ userId: user?.id, clientKey: key, kind: "assistant", model: activeModel(), ...r.usage });
    return NextResponse.json({ analysis: r.text, sources: r.sources.map((s) => ({ id: s.id, title: s.title, url: s.url, publisher: s.publisher })) });
  } catch (e) {
    const info = describeAiError(e);
    await logError("compare", info.message);
    return NextResponse.json({ error: info.message }, { status: info.config ? 503 : 502 });
  }
}
