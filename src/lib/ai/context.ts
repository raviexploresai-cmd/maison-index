import "server-only";
import { type Catalogue, norm, positionsFor, sourcesFor } from "../data/catalogue";
import { fmtDate } from "../format";
import type { Source } from "../types";

/** Finds archive entities mentioned in free text and serialises them as cited context. */
export function archiveContext(cat: Catalogue, text: string, opts: { designers?: string[]; limit?: number } = {}) {
  const t = ` ${norm(text)} `;
  const has = (name: string) => {
    const n = norm(name);
    return n.length > 2 && t.includes(` ${n} `);
  };
  const surnameHits = (name: string) => {
    const parts = norm(name).split(" ");
    const last = parts[parts.length - 1];
    return last.length > 4 && t.includes(` ${last} `);
  };
  const designers = cat.designers.filter((d) => opts.designers?.includes(d.slug) || has(d.name) || (d.aka ?? []).some(has) || surnameHits(d.name)).slice(0, opts.limit ?? 6);
  const houses = cat.houses.filter((h) => has(h.name)).slice(0, 4);
  const concepts = cat.concepts.filter((c) => has(c.name)).slice(0, 3);

  const sources = new Map<string, Source>();
  const cite = (ids: string[]) => {
    const ss = sourcesFor(cat, ids).slice(0, 4);
    ss.forEach((s) => sources.set(s.id, s));
    return ss.map((s) => `{${s.id}}`).join("");
  };
  const lines: string[] = [];
  for (const d of designers) {
    lines.push(`DESIGNER ${d.name} (${d.nationality}; ${d.period}${d.born ? `; born ${d.born}` : ""}${d.died ? `; died ${d.died}` : ""}) ${cite(d.sourceIds)}\n  ${d.intro}`);
    for (const p of positionsFor(cat, { designer: d.slug }))
      lines.push(`  - ${p.role}, ${cat.houses.find((h) => h.slug === p.houseSlug)?.name}: ${fmtDate(p.start)}–${p.end ? fmtDate(p.end) : p.status === "current" ? "present" : "?"}${p.announced ? ` (announced ${p.announced})` : ""}${p.firstCollection ? `; first collection ${p.firstCollection}` : ""} [${p.status}, ${p.verification}] ${cite(p.sourceIds)}`);
    for (const c of d.concepts) lines.push(`  - Design language (editorial interpretation): ${c.concept} — ${c.reason}`);
  }
  for (const h of houses) {
    lines.push(`HOUSE ${h.name} (founded ${h.foundedYear ?? "?"}, ${h.headquarters}) ${cite(h.sourceIds)}\n  ${h.background}\n  Codes: ${h.brandCodes.join(", ")}${h.leadershipNote ? `\n  Leadership note: ${h.leadershipNote}` : ""}`);
    for (const p of cat.positions.filter((p) => p.houseSlug === h.slug && p.status === "current"))
      lines.push(`  - Current: ${p.designerName}, ${p.role}, since ${fmtDate(p.start)} ${cite(p.sourceIds)}`);
  }
  for (const c of concepts) lines.push(`CONCEPT ${c.name}: ${c.definition} History: ${c.history}`);
  return { text: lines.join("\n"), sources: [...sources.values()], designers, houses };
}

