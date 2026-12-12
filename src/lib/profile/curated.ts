import type { Catalogue } from "../data/catalogue";
import { positionsFor, sourcesFor } from "../data/catalogue";
import { CATEGORY_LABEL, SCOPE_LABEL, fmtDate } from "../format";
import { SECTIONS } from "../research/schema";
import type { Designer, ResearchItem, ResearchSection, Source } from "../types";

const NOT_FOUND = "Reliable information not found.";

/**
 * Builds the fixed ten-section structure from the curated register only, so
 * every designer page has the same shape before (or without) an AI study.
 * Nothing here is generated: empty sections say so.
 */
export function curatedSections(d: Designer, cat: Catalogue): { sections: ResearchSection[]; sources: Source[] } {
  const positions = positionsFor(cat, { designer: d.slug });
  const houseName = (slug: string) => cat.houses.find((h) => h.slug === slug)?.name ?? slug;
  const collections = cat.collections.filter((c) => c.designerSlugs.includes(d.slug)).sort((a, b) => a.year - b.year);
  const ids = new Set<string>([...d.sourceIds, ...positions.flatMap((p) => p.sourceIds), ...collections.flatMap((c) => c.sourceIds)]);
  const sources = sourcesFor(cat, [...ids]);

  const posItem = (p: (typeof positions)[number]): ResearchItem => ({
    heading: `${p.role}, ${houseName(p.houseSlug)}`,
    subheading: `${fmtDate(p.start)} – ${p.end ? fmtDate(p.end) : p.status === "announced" ? "(announced)" : "present"}`,
    body: p.note ?? "",
    status: p.verification,
    sourceIds: p.sourceIds,
    meta: Object.fromEntries(
      [
        ["Scope", SCOPE_LABEL[p.scope] ?? p.scope],
        ["Announced", p.announced ? fmtDate(p.announced) : ""],
        ["First collection", p.firstCollection ?? ""],
        ["Verified on", p.verifiedOn ? fmtDate(p.verifiedOn) : ""],
      ].filter(([, v]) => v),
    ),
  });

  const current = positions.filter((p) => p.status === "current" || p.status === "announced");
  const past = positions.filter((p) => p.status === "former" || p.status === "founder");
  const founded = positions.filter((p) => p.status === "founder");

  const byKey: Record<string, Omit<ResearchSection, "key" | "title">> = {
    identity: {
      summary: d.intro,
      claims: [],
      fields: Object.fromEntries(
        [
          ["Full name", d.name],
          ["Also known as", (d.aka ?? []).join(", ")],
          ["Nationality", d.nationality],
          ["Country of practice", d.country],
          ["Born", d.born ? `${fmtDate(d.born)}${d.birthplace ? `, ${d.birthplace}` : ""}` : ""],
          ["Died", d.died ? fmtDate(d.died) : ""],
          ["Education", d.education.join("; ")],
          ["Fashion capitals", d.capitals.join(", ")],
          ["Categories", d.categories.map((c) => CATEGORY_LABEL[c]).join(", ")],
          ["Active", d.period],
        ].filter(([, v]) => v),
      ),
      items: [],
    },
    heritage: {
      summary: positions.length
        ? `Houses associated with ${d.name}: ${Array.from(new Set(positions.map((p) => houseName(p.houseSlug)))).join(", ")}. See each house page for its founding history and brand codes.`
        : NOT_FOUND,
      claims: [],
      items: founded.map(posItem),
    },
    design_language: {
      summary: d.concepts.length ? "Editorial associations between this designer and design concepts, each grounded in documented work. These are analytical interpretations, not factual claims." : NOT_FOUND,
      claims: [],
      items: d.concepts.map((c) => ({
        heading: cat.concepts.find((k) => k.slug === c.concept)?.name ?? c.concept,
        body: c.reason,
        status: "analytical_interpretation",
        sourceIds: [],
        meta: { Concept: c.concept },
      })),
    },
    collections: {
      summary: collections.length ? "" : NOT_FOUND,
      claims: [],
      items: collections.map((c) => ({
        heading: c.title,
        subheading: `${houseName(c.houseSlug)} · ${c.season} ${c.year}`,
        body: c.description,
        status: c.verification,
        sourceIds: c.sourceIds,
        meta: { Link: `/runway/${c.slug}` },
      })),
    },
    iconic_works: { summary: NOT_FOUND, claims: [], items: [] },
    collaborations: { summary: NOT_FOUND, claims: [], items: [] },
    journey: { summary: positions.length ? "" : NOT_FOUND, claims: [], items: positions.map(posItem) },
    present: {
      summary: current.length ? "" : d.died ? `${d.name} died in ${fmtDate(d.died)}.` : "No current creative-director position is recorded in the register.",
      claims: [],
      items: current.map(posItem),
    },
    evolution: { summary: past.length ? "" : NOT_FOUND, claims: [], items: past.map(posItem) },
    references: {
      summary: `${sources.length} sources attached to this record.`,
      claims: [],
      items: [],
    },
  };

  return {
    sections: SECTIONS.map((s) => ({ key: s.key, title: s.title, ...byKey[s.key] })),
    sources,
  };
}
