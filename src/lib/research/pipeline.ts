import "server-only";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { addUsage, claude, emptyUsage, FALLBACK, MODEL, type UsageTally } from "../ai/claude";
import type { Candidate, Claim, Designer, ResearchJob, ResearchProfile, ResearchSection, Source, VerificationStatus } from "../types";
import { harvest, searchProvider } from "./providers";
import { IdentifySchema, MODE_GUIDE, SECTIONS, SynthesisSchema, type Synthesis } from "./schema";
import { RANK, SourceRegistry } from "./sources";

/**
 * The research pipeline. Each exported stage is idempotent and returns the
 * state needed to resume, so a job can be continued by another invocation
 * after a timeout.
 *
 *   identify → gather (1–4 briefs) → synthesize → validate → profile
 */

export const today = () => new Date().toISOString().slice(0, 10);

const SYSTEM_RESEARCHER = (date: string) => `You are the research engine of MAISON INDEX, a fashion research platform used by professional designers and fashion-design graduates.
Today's date is ${date}. Your training knowledge may be out of date: confirm every current role, appointment and recent collection with live web sources, and prefer the most recent authoritative reporting.
Source priority: (1) official house announcements, group press releases (LVMH, Kering, Prada Group, OTB, Richemont, Puig…) and official biographies; (2) museum collection records and exhibition catalogues; (3) designer interviews; (4) reputable fashion publications (Vogue Runway, WWD, The Business of Fashion, The New York Times, AnOther, Dazed, W, FashionUnited); (5) encyclopaedias only as a starting point.
Rules: retrieve and read substantive page content with web_fetch for the most important sources instead of relying on snippets. Never bypass paywalls or log-ins; if a page is inaccessible, use another source. Never invent names, dates, collection titles, quotations or collaborations. When sources disagree, report each version with its date and source. Distinguish announcement date, effective start date, departure date and first-collection date. Separate documented facts from your interpretation. Write factual research notes, not prose for publication.`;

/* eslint-disable @typescript-eslint/no-explicit-any */

export async function identify(query: string, usage: UsageTally): Promise<{ outcome: string; candidates: Candidate[]; explanation: string; notes: string; sources: Source[] }> {
  const client = claude();
  const registry = new SourceRegistry(today());
  const stream = client.beta.messages.stream({
    model: MODEL(),
    max_tokens: 8000,
    system: SYSTEM_RESEARCHER(today()),
    output_config: { effort: "low" },
    tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 3 }],
    messages: [
      {
        role: "user",
        content: `A user of a fashion research platform searched for: "${query}".
Identify who this refers to. Search the web. Determine whether it is (a) one clearly identifiable fashion designer / creative director / couturier / costume designer, (b) ambiguous between several real people (list each, especially if more than one works in fashion), (c) a real person or brand who is not a fashion designer (e.g. a fashion house, a model, an actor), or (d) not found.
Finish with a short factual note on the most likely identity: full name, nationality, main roles and dates.`,
      },
    ],
    ...FALLBACK,
  } as any);
  const msg: any = await stream.finalMessage();
  addUsage(usage, msg.usage);
  const notes = harvest(msg.content, registry);

  const parsed: any = await client.messages.parse({
    model: MODEL(),
    max_tokens: 4000,
    output_config: { effort: "low", format: zodOutputFormat(IdentifySchema) },
    messages: [
      {
        role: "user",
        content: `Query: "${query}"\n\nResearch notes:\n${notes}\n\nClassify the outcome. Use "single" only when one fashion-design identity clearly dominates. Use "ambiguous" when two or more real people could reasonably be meant. Use "not_a_designer" when the query is a real person or entity who is not a fashion designer (explain what they are; if it is a fashion house, say so). Candidates: give a one-line description and a disambiguator (e.g. "Belgian, Chanel artistic director since 2025"). Do not invent people.`,
      },
    ],
  } as any);
  addUsage(usage, parsed.usage);
  const out = parsed.parsed_output ?? { outcome: "not_found", candidates: [], explanation: "The identification step returned no structured result." };
  return { outcome: out.outcome, candidates: out.candidates, explanation: out.explanation, notes, sources: registry.all() };
}

export async function gatherBrief(job: ResearchJob, briefIndex: number, existing: Source[], usage: UsageTally): Promise<{ notes: string; sources: Source[] }> {
  const guide = MODE_GUIDE[job.mode];
  const brief = guide.briefs[briefIndex];
  const subject = job.chosenIdentity ?? job.query;
  const registry = new SourceRegistry(today(), existing);
  const provider = searchProvider();
  const notes = await provider.research(
    {
      system: SYSTEM_RESEARCHER(today()),
      prompt: `Research subject: ${subject}
Research brief ${briefIndex + 1} of ${guide.briefs.length} (${brief.topic}) for a ${guide.label}.
Find and read sources on: ${brief.focus}.
Write detailed research notes organised under clear headings. Include exact dates, seasons, collection titles and names only when a source supports them. Note conflicting information explicitly. Note what you could not find.`,
      maxSearches: guide.searches,
      maxFetches: guide.fetches,
      effort: guide.effort,
    },
    registry,
    usage,
  );
  return { notes: `## Brief: ${brief.topic}\n\n${notes}`, sources: registry.all() };
}

export async function synthesize(job: ResearchJob, dossier: string, sources: Source[], usage: UsageTally): Promise<Synthesis> {
  const guide = MODE_GUIDE[job.mode];
  const subject = job.chosenIdentity ?? job.query;
  const ranked = [...sources].sort((a, b) => RANK[b.type] - RANK[a.type]);
  const sourceList = ranked.map((s) => `${s.id} | ${s.type} | ${s.publisher} | ${s.title} | ${s.url}`).join("\n");
  const client = claude();
  const stream = client.messages.stream({
    model: MODEL(),
    max_tokens: job.mode === "academic" ? 64000 : 32000,
    output_config: { effort: job.mode === "academic" ? "high" : "medium", format: zodOutputFormat(SynthesisSchema) },
    system: `You are the senior research editor of MAISON INDEX. Convert research notes into a structured designer profile. Today's date is ${today()}.
Hard rules:
- Use ONLY information present in the research notes. Do not add facts from memory.
- Cite with source ids exactly as listed (e.g. "S4"). Never cite an id that is not in the source list.
- Every claim gets a status: "verified" (supported by a reliable source, ideally official or two independent sources), "partially_verified" (some details supported, others uncertain), "unconfirmed" (no reliable support; say so), "analytical_interpretation" (your reasoned reading of documented work — must still cite the documented work it interprets).
- In design-language analysis, separate documented techniques (cite them) from interpretation (status analytical_interpretation). Never assign techniques because they sound plausible.
- Never invent collection names; if a collection has no official title, use the season label (e.g. "Spring/Summer 2019").
- For appointments, keep announcement, start, departure and first-collection dates distinct; qualify uncertain dates ("c. 2004", "reported 2025").
- If a section lacks reliable information, set summary to "Reliable information not found." and list what is missing. Do not pad with generic language.
- Distinguish the designer's personal work from wider fashion-house studio work in collaborations.
- Record contradictions between sources with dates and explain which source is more authoritative.
Depth for this ${guide.label}: ${guide.depth}`,
    messages: [
      {
        role: "user",
        content: `Subject: ${subject}

Required sections, in this exact order (omit "references", which is generated from the source list):
${SECTIONS.filter((s) => s.key !== "references").map((s) => `${s.n} ${s.key} — ${s.title}`).join("\n")}

Section guidance:
- identity: fields for Full name, Nationality, Date of birth, Education, Fashion institution, Current designation, Current fashion house, Year of appointment, Previous positions, Independent label; summary = brief professional introduction.
- heritage: the house most associated with them (or their own label if independent). fields: Founded, Founder, Country, Original philosophy, Brand identity, Signature products, Signature craftsmanship, Present positioning. items: milestones and previous creative directors (heading = name or milestone, meta Dates).
- design_language: items with subheading exactly one of "A. Silhouettes", "B. Materials", "C. Construction", "D. Surface development", "E. Colour language", "F. Design philosophy", "G. Influences", "H. Signature identity". H must answer "What makes this designer's work recognisable even without the label?" using named collections or garments.
- collections: one item per collection. heading = collection title or season label; subheading = house. meta labels: Season, Year, Fashion week, Category (Spring/Summer, Autumn/Winter, Resort, Pre-Fall, Haute Couture, Menswear, Womenswear), Theme, Inspiration, Silhouettes, Materials, Colours, Surface techniques, Standout garments, Critical reception. body = design concept and importance.
- iconic_works: items (garments, silhouettes, bags, shoes, accessories, experimental pieces) with meta Year, Type, and body = relevance.
- collaborations: items with meta Date, Personality, Contribution, Personal or studio work; body = significance.
- journey: chronological items. heading = role; subheading = organisation; meta: Dates, Type (Education, Early role, Senior role, Design director, Creative director, Own label, Award, Mentor).
- present: current role, responsibilities, latest collections, recent campaigns and projects, officially announced upcoming work. Add a field "Researched on" = ${today()}.
- evolution: how the language developed, influence of earlier roles, consistency vs change across houses, reinterpretation of house codes, differences from predecessors — using collections as evidence.

identity.intro: two or three sentences for a directory card. identity.isFashionDesigner: false if the notes show this is not a fashion designer.

SOURCE LIST (id | type | publisher | title | url):
${sourceList}

RESEARCH NOTES:
${dossier}`,
      },
    ],
  } as any);
  const msg: any = await stream.finalMessage();
  addUsage(usage, msg.usage);
  if (msg.stop_reason === "refusal") throw new Error("The AI model declined to generate this profile.");
  if (msg.stop_reason === "max_tokens") throw new Error("The profile was too long to generate in one pass. Retry, or choose Detailed Study.");
  const text = msg.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
  return SynthesisSchema.parse(JSON.parse(text));
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Citation validation + claim-to-source mapping + reference section. */
export function validate(syn: Synthesis, sources: Source[]): { sections: ResearchSection[]; report: ResearchProfile["citationReport"]; usedSources: Source[] } {
  const valid = new Set(sources.map((s) => s.id));
  let total = 0, ok = 0, removed = 0;
  const notes: string[] = [];
  const clean = (ids: string[]) => {
    const out: string[] = [];
    for (const id of ids) {
      total++;
      if (valid.has(id)) { ok++; out.push(id); } else { removed++; }
    }
    return [...new Set(out)];
  };
  const downgrade = (st: VerificationStatus, ids: string[]): VerificationStatus => {
    if (ids.length === 0 && (st === "verified" || st === "partially_verified")) return "unconfirmed";
    if (st === "verified" && ids.every((id) => sources.find((s) => s.id === id)?.type === "other")) return "partially_verified";
    return st;
  };
  const usedClaims = new Map<string, string[]>();
  const sections: ResearchSection[] = SECTIONS.filter((s) => s.key !== "references").map((def) => {
    const s = syn.sections.find((x) => x.key === def.key);
    if (!s) return { key: def.key, title: def.title, summary: "Reliable information not found.", claims: [], items: [], fields: {}, missing: ["Section not produced"] };
    const claims: Claim[] = s.claims.map((c) => {
      const ids = clean(c.sourceIds);
      ids.forEach((id) => usedClaims.set(id, [...(usedClaims.get(id) ?? []), c.text]));
      return { text: c.text, status: downgrade(c.status, ids), sourceIds: ids };
    });
    const items = s.items.map((it) => {
      const ids = clean(it.sourceIds);
      ids.forEach((id) => usedClaims.set(id, [...(usedClaims.get(id) ?? []), it.heading]));
      return { heading: it.heading, subheading: it.subheading || null, body: it.body, status: downgrade(it.status, ids), sourceIds: ids, meta: Object.fromEntries(it.meta.filter((m) => m.value).map((m) => [m.label, m.value])) };
    });
    const fields = Object.fromEntries(s.fields.filter((f) => f.value).map((f) => {
      const ids = clean(f.sourceIds);
      return [f.label, ids.length ? `${f.value} [${ids.join(", ")}]` : f.value];
    }));
    return { key: def.key, title: def.title, summary: s.summary, claims, items, fields, missing: s.missing };
  });
  if (removed) notes.push(`${removed} citation(s) referred to sources that were not retrieved during research and were removed.`);
  const usedSources = sources
    .filter((s) => usedClaims.has(s.id))
    .map((s) => ({ ...s, claims: [...new Set(usedClaims.get(s.id))].slice(0, 6) }))
    .sort((a, b) => RANK[b.type] - RANK[a.type]);
  const unused = sources.length - usedSources.length;
  if (unused > 0) notes.push(`${unused} retrieved source(s) were consulted but not cited in the final profile.`);
  sections.push({
    key: "references",
    title: "Research References",
    summary: `${usedSources.length} sources cited, ranked by authority (official → museum/academic → interviews → press → encyclopaedia). Research date ${today()}.`,
    claims: [],
    items: usedSources.map((s) => ({ heading: s.title, subheading: s.publisher, body: (s.claims ?? []).join(" · "), status: "verified" as VerificationStatus, sourceIds: [s.id], meta: { Type: s.type, URL: s.url, Published: s.publishedAt ?? "—", Accessed: s.accessedAt } })),
  });
  return { sections, report: { total, valid: ok, removed, notes }, usedSources };
}

export function designerFromSynthesis(slug: string, syn: Synthesis, sources: Source[]): Designer {
  const i = syn.identity;
  const nf = (v: string) => (/not found|unknown|^$/i.test(v) ? null : v);
  return {
    slug,
    name: i.fullName,
    nationality: nf(i.nationality) ?? "",
    country: nf(i.country) ?? "",
    born: nf(i.born),
    died: nf(i.died),
    education: i.education.filter((e) => nf(e)),
    capitals: i.capitals,
    categories: i.categories,
    careerStage: i.careerStage,
    period: i.period,
    intro: i.intro,
    concepts: [],
    sourceIds: sources.slice(0, 8).map((s) => s.id),
    verification: "ai_researched_draft",
    portrait: null,
    updatedAt: new Date().toISOString(),
    origin: "ai",
  };
}

export { emptyUsage };
