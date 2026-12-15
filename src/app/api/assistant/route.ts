import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { groundedAnswer } from "@/lib/ai/assist";
import { describeAiError } from "@/lib/ai/claude";
import { activeModel } from "@/lib/ai/llm";
import { archiveContext } from "@/lib/ai/context";
import { clientKey, getUser } from "@/lib/auth";
import { getCatalogue } from "@/lib/data/catalogue";
import { logError, logUsage } from "@/lib/data/store";
import { configIssues, hasAI, webSearchProvider } from "@/lib/env";
import { checkAssistantAllowed } from "@/lib/research/limits";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Body = z.object({
  question: z.string().trim().min(3, "Ask a fuller question.").max(2000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(12000) })).max(20).default([]),
  web: z.boolean().default(true),
});

const SYSTEM = `You are the ATELIER ATLAS fashion research assistant, for designers, students, researchers and luxury professionals.
Rules:
- Ground answers in the ATELIER ATLAS archive context first, then in web search results. Do not state facts from memory without a source; if you cannot find support, say so plainly.
- Cite every factual statement with the [S#] marker of the archive source it comes from. Web search results are cited automatically. Never invent a marker, quotation, date, collection title or reference.
- Clearly separate facts from interpretation: put analysis, comparison or opinion under a line that begins "Interpretation:".
- Distinguish appointment announcements, start dates, departures and first collections. Note the date of any "current" information.
- Respect paywalls and site terms; do not reproduce long copyrighted passages.
- Write in clear, elegant prose. Use short paragraphs and, where useful, bullet points (lines starting "- "). Keep answers focused (usually 150–450 words).`;

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  if (!hasAI()) return NextResponse.json({ error: "The AI assistant is not configured on this deployment.", config: configIssues().find((i) => i.key === "GEMINI_API_KEY") }, { status: 503 });
  const user = await getUser();
  const key = await clientKey();
  const blocked = await checkAssistantAllowed({ userId: user?.id, isAdmin: user?.isAdmin, clientKey: key });
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });

  const { question, history, web } = parsed.data;
  const cat = await getCatalogue();
  const ctx = archiveContext(cat, [question, ...history.slice(-2).map((h) => h.content)].join(" "));
  try {
    const r = await groundedAnswer({ system: SYSTEM, history, question, archive: ctx.sources.map((source) => ({ source })), archiveText: ctx.text, maxSearches: web && webSearchProvider() ? 4 : 0 });
    await logUsage({ userId: user?.id, clientKey: key, kind: "assistant", model: activeModel(), ...r.usage });
    return NextResponse.json({
      answer: r.text,
      sources: r.sources.map((s) => ({ id: s.id, title: s.title, url: s.url, publisher: s.publisher })),
      usedWeb: r.usedWeb,
      archive: { designers: ctx.designers.map((d) => ({ slug: d.slug, name: d.name })), houses: ctx.houses.map((h) => ({ slug: h.slug, name: h.name })) },
    });
  } catch (e) {
    const info = describeAiError(e);
    await logError("assistant", info.message, { raw: e instanceof Error ? e.message : String(e) });
    return NextResponse.json({ error: info.message }, { status: info.config ? 503 : 502 });
  }
}
