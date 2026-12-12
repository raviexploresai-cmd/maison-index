import * as z from "zod/v4";
import type { ResearchMode } from "../types";

/** Fixed section order for every designer profile, regardless of designer or mode. */
export const SECTIONS = [
  { key: "identity", n: "01", title: "Designer Identity" },
  { key: "heritage", n: "02", title: "Brand Heritage" },
  { key: "design_language", n: "03", title: "Design Language" },
  { key: "collections", n: "04", title: "Major Runway Collections" },
  { key: "iconic_works", n: "05", title: "Iconic Works" },
  { key: "collaborations", n: "06", title: "Celebrity & Cultural Collaborations" },
  { key: "journey", n: "07", title: "Professional Journey" },
  { key: "present", n: "08", title: "Present Work" },
  { key: "evolution", n: "09", title: "Previous Work & Creative Evolution" },
  { key: "references", n: "10", title: "Research References" },
] as const;

export type SectionKey = (typeof SECTIONS)[number]["key"];

const status = z.enum(["verified", "partially_verified", "unconfirmed", "analytical_interpretation"]);
const kv = z.object({ label: z.string(), value: z.string(), sourceIds: z.array(z.string()) });

export const SynthesisSchema = z.object({
  identity: z.object({
    fullName: z.string(),
    isFashionDesigner: z.boolean(),
    nationality: z.string(),
    country: z.string(),
    born: z.string(),
    died: z.string(),
    education: z.array(z.string()),
    capitals: z.array(z.string()),
    categories: z.array(
      z.enum(["luxury", "haute_couture", "ready_to_wear", "menswear", "womenswear", "avant_garde", "independent", "emerging", "sustainable", "costume_design", "textile_innovation", "experimental"]),
    ),
    careerStage: z.enum(["established", "emerging", "independent", "historical"]),
    period: z.string(),
    intro: z.string(),
  }),
  sections: z.array(
    z.object({
      key: z.enum(["identity", "heritage", "design_language", "collections", "iconic_works", "collaborations", "journey", "present", "evolution"]),
      summary: z.string(),
      claims: z.array(z.object({ text: z.string(), status, sourceIds: z.array(z.string()) })),
      fields: z.array(kv),
      items: z.array(
        z.object({
          heading: z.string(),
          subheading: z.string(),
          body: z.string(),
          status,
          sourceIds: z.array(z.string()),
          meta: z.array(z.object({ label: z.string(), value: z.string() })),
        }),
      ),
      missing: z.array(z.string()),
    }),
  ),
  contradictions: z.array(
    z.object({
      topic: z.string(),
      positions: z.array(z.object({ claim: z.string(), sourceIds: z.array(z.string()), date: z.string() })),
      assessment: z.string(),
    }),
  ),
  researchGaps: z.array(z.string()),
});

export type Synthesis = z.infer<typeof SynthesisSchema>;

export const IdentifySchema = z.object({
  outcome: z.enum(["single", "ambiguous", "not_a_designer", "not_found"]),
  candidates: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      isFashionDesigner: z.boolean(),
      confidence: z.enum(["high", "medium", "low"]),
      disambiguator: z.string(),
    }),
  ),
  explanation: z.string(),
});

export type Identify = z.infer<typeof IdentifySchema>;

export const MODE_GUIDE: Record<ResearchMode, { label: string; blurb: string; depth: string; briefs: { topic: string; focus: string }[]; searches: number; fetches: number; effort: "low" | "medium" | "high" }> = {
  quick: {
    label: "Quick Study",
    blurb: "A concise, sourced overview: identity, current position, house, design-language summary, key collections and career.",
    depth: "Be concise. Each section: 1 short paragraph. Design language: 3–5 items. Collections: the 3–5 most important. Journey: key roles only. Other sections may be brief but must still be present.",
    briefs: [{ topic: "overview", focus: "identity, nationality, birth date, education, current role and fashion house with appointment date, previous roles with dates, own label, the house's founding and heritage, signature design characteristics, 3–5 most important collections with seasons, and notable collaborations" }],
    searches: 6, fetches: 4, effort: "medium",
  },
  detailed: {
    label: "Detailed Study",
    blurb: "Professional depth: full background, house heritage, design-language analysis, silhouettes, materials, techniques, collections, collaborations and evolution.",
    depth: "Provide meaningful analysis. Design language: cover all eight sub-areas (A–H). Collections: 6–10 with full metadata. Journey: every documented role. Each section 1–3 paragraphs plus items.",
    briefs: [
      { topic: "career and heritage", focus: "identity, nationality, birth date, education and institutions, first jobs, every professional position with exact or qualified dates (appointment, start, departure, debut collection), awards, own label, current role and responsibilities, and the history, founders, codes and previous creative directors of their current or most important fashion house" },
      { topic: "design language and work", focus: "documented silhouettes, proportions, materials and fabrics, construction and tailoring, surface techniques, colour, philosophy and influences, with evidence from named collections (season, year, fashion week, concept, standout looks, critical reception), iconic garments and accessories, verified collaborations (celebrities, film, theatre, exhibitions) and how the work evolved across houses" },
    ],
    searches: 7, fetches: 5, effort: "medium",
  },
  academic: {
    label: "Academic Study",
    blurb: "Comprehensive research: everything in Detailed plus garment, pattern and construction analysis, textile and surface research, cultural and historical influences, collection-by-collection analysis, bibliography and research gaps.",
    depth: "Provide extensive, evidence-backed research. Design language: all eight sub-areas with multiple items each, including pattern-cutting, draping, embroidery, textile experimentation and material innovation. Collections: collection-by-collection analysis (10–16 where documented), separated by Spring/Summer, Autumn/Winter, Resort, Pre-Fall, Haute Couture, Menswear and Womenswear. Journey: complete chronology with mentors and awards. Identify research gaps explicitly.",
    briefs: [
      { topic: "biography, career and house heritage", focus: "identity, education, mentors, every professional position with precise qualified dates (announcement, start, departure, first collection), awards and honours, own labels, and the full heritage of each fashion house they led: founders, philosophy, codes, signature craftsmanship, milestones, predecessors and successors" },
      { topic: "garment, construction and material analysis", focus: "documented silhouettes and proportion, pattern-cutting approaches, draping, tailoring, layering and structural experimentation, fabrics and experimental or sustainable materials, surface development (embroidery, printing, pleating, appliqué, texture), colour language, as described in interviews, museum records, reviews and official collection notes" },
      { topic: "collection-by-collection record", focus: "a chronological record of runway collections across their career with official titles where they exist, season, year, fashion week, category, theme and inspiration, key looks, materials, colours and critical reception from reputable runway publications" },
      { topic: "cultural reach and present work", focus: "verified collaborations with celebrities, musicians, artists and filmmakers, film or theatre costume, red-carpet looks, campaigns, museum exhibitions, cultural and historical influences cited by the designer, latest collections and officially announced upcoming work" },
    ],
    searches: 8, fetches: 6, effort: "high",
  },
};
