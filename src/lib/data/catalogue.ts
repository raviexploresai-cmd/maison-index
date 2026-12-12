import "server-only";
import { cache } from "react";
import type { Collection, DesignConcept, Designer, FashionHouse, Source, VerificationStatus } from "../types";
import { DESIGNERS } from "../seed/designers";
import { HOUSES } from "../seed/houses";
import { POSITIONS, type SeedPosition } from "../seed/positions";
import { COLLECTIONS } from "../seed/collections";
import { CONCEPTS } from "../seed/concepts";
import { SOURCES } from "../seed/sources";
import { supabasePublic } from "../supabase/server";
import { memory } from "./memory";

export type PositionRow = SeedPosition;

export interface Catalogue {
  designers: Designer[];
  houses: FashionHouse[];
  positions: PositionRow[];
  collections: Collection[];
  concepts: DesignConcept[];
  sources: Record<string, Source>;
  /** Editor-entered records (Supabase only). */
  works: { designerSlug: string | null; houseSlug: string | null; title: string; kind: string | null; year: string | null; relevance: string | null; sourceIds: string[]; verification: VerificationStatus }[];
  collaborations: { designerSlug: string | null; project: string; date: string | null; personality: string | null; contribution: string | null; significance: string | null; personalOrStudio: string | null; sourceIds: string[]; verification: VerificationStatus }[];
  careers: { designerSlug: string; kind: string; organisation: string | null; role: string | null; start: string | null; end: string | null; description: string | null; sourceIds: string[]; verification: VerificationStatus }[];
  backend: "supabase" | "seed";
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapDesigner = (r: any): Designer => ({
  slug: r.slug, name: r.name, aka: r.aka ?? [], nationality: r.nationality ?? "", country: r.country ?? "",
  born: r.born, died: r.died, education: r.education ?? [], capitals: r.capitals ?? [], categories: r.categories ?? [],
  careerStage: r.career_stage ?? "established", period: r.period ?? "", intro: r.intro ?? "",
  concepts: (r.designer_design_languages ?? []).map((x: any) => ({ concept: x.concept_slug, reason: x.reason })),
  sourceIds: r.source_ids ?? [], verification: r.verification, portrait: r.portrait ?? null,
  updatedAt: r.updated_at, origin: r.origin,
});
const mapHouse = (r: any): FashionHouse => ({
  slug: r.slug, name: r.name, founders: r.founders ?? [], foundedYear: r.founded_year, headquarters: r.headquarters ?? "",
  country: r.country ?? "", parentCompany: r.parent_company, background: r.background ?? "", philosophy: r.philosophy ?? "",
  signatureProducts: r.signature_products ?? [], craftsmanship: r.craftsmanship ?? [], materials: r.materials ?? [],
  brandCodes: r.brand_codes ?? [], notableCollaborations: r.notable_collaborations ?? [], leadershipNote: r.leadership_note,
  sourceIds: r.source_ids ?? [], verification: r.verification, updatedAt: r.updated_at,
});
const mapPosition = (r: any, names: Record<string, string>): PositionRow => ({
  designerSlug: r.designer_slug, designerName: names[r.designer_slug] ?? r.designer_slug, houseSlug: r.house_slug,
  role: r.role, scope: r.scope, announced: r.announced, start: r.start_date, end: r.end_date, firstCollection: r.first_collection,
  status: r.status, sourceIds: r.source_ids ?? [], verifiedOn: r.verified_on, verification: r.verification, note: r.note,
});
const mapCollection = (r: any): Collection => ({
  slug: r.slug, title: r.title, designerSlugs: r.designer_slugs ?? [], houseSlug: r.house_slug, season: r.season, year: r.year,
  fashionWeek: r.fashion_week, type: r.collection_type, gender: r.gender, description: r.description ?? "",
  inspiration: r.inspiration, analysis: r.analysis, keyLooks: r.key_looks ?? [], materials: r.materials ?? [],
  silhouettes: r.silhouettes ?? [],
  images: (r.collection_images ?? []).map((i: any) => ({
    url: i.url, source: i.source, sourceUrl: i.source_url, photographer: i.photographer, copyright: i.copyright,
    licence: i.licence, attribution: i.attribution, displayAllowed: i.display_allowed,
  })),
  sourceIds: r.source_ids ?? [], verification: r.verification,
});
const mapConcept = (r: any): DesignConcept => ({
  slug: r.slug, name: r.name, definition: r.definition ?? "", history: r.history ?? "", characteristics: r.characteristics ?? [],
  materials: r.materials ?? [], silhouettes: r.silhouettes ?? [], construction: r.construction ?? [], houses: r.houses ?? [],
  collections: r.collections ?? [], furtherReading: r.further_reading ?? [],
});
const mapSource = (r: any): Source => ({
  id: r.id, title: r.title, publisher: r.publisher ?? "", author: r.author, publishedAt: r.published_at, url: r.url,
  type: r.source_type, accessedAt: r.accessed_at,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

function seedCatalogue(): Catalogue {
  const extra = memory().aiDesigners;
  return {
    designers: [...DESIGNERS, ...extra.filter((d) => !DESIGNERS.some((x) => x.slug === d.slug))],
    houses: HOUSES,
    positions: POSITIONS,
    collections: COLLECTIONS,
    concepts: CONCEPTS,
    sources: Object.fromEntries([...SOURCES, ...memory().extraSources].map((s) => [s.id, s])),
    works: [],
    collaborations: [],
    careers: [],
    backend: "seed",
  };
}

async function supabaseCatalogue(): Promise<Catalogue | null> {
  const db = supabasePublic();
  if (!db) return null;
  const [d, h, p, c, k, s, w, cb, cr] = await Promise.all([
    db.from("designers").select("*, designer_design_languages(concept_slug, reason)").in("status", ["published", "stub"]).limit(5000),
    db.from("fashion_houses").select("*").in("status", ["published", "stub"]).limit(2000),
    db.from("designer_positions").select("*").limit(20000),
    db.from("collections").select("*, collection_images(*)").eq("status", "published").order("year", { ascending: false }).limit(5000),
    db.from("design_languages").select("*"),
    db.from("research_sources").select("*").limit(20000),
    db.from("iconic_works").select("*").limit(5000),
    db.from("collaborations").select("*").limit(5000),
    db.from("career_experiences").select("*").order("start_date").limit(10000),
  ]);
  const err = d.error ?? h.error ?? p.error ?? c.error ?? k.error ?? s.error;
  if (err) {
    console.error("[catalogue] Supabase read failed, falling back to bundled dataset:", err.message);
    return null;
  }
  // If the database has not been seeded yet, use the bundled dataset.
  if (!d.data?.length) return null;
  const allDesigners = d.data.map(mapDesigner);
  const names = Object.fromEntries(allDesigners.map((x) => [x.slug, x.name]));
  return {
    designers: d.data.filter((r) => r.status === "published").map(mapDesigner),
    houses: (h.data ?? []).filter((r) => r.status === "published").map(mapHouse),
    positions: (p.data ?? []).map((r) => mapPosition(r, names)),
    collections: (c.data ?? []).map(mapCollection),
    concepts: (k.data ?? []).map(mapConcept),
    sources: Object.fromEntries((s.data ?? []).map((r) => [r.id, mapSource(r)])),
    works: (w.data ?? []).map((r) => ({ designerSlug: r.designer_slug, houseSlug: r.house_slug, title: r.title, kind: r.kind, year: r.year, relevance: r.relevance, sourceIds: r.source_ids ?? [], verification: r.verification })),
    collaborations: (cb.data ?? []).map((r) => ({ designerSlug: r.designer_slug, project: r.project, date: r.date, personality: r.personality, contribution: r.contribution, significance: r.significance, personalOrStudio: r.personal_or_studio, sourceIds: r.source_ids ?? [], verification: r.verification })),
    careers: (cr.data ?? []).map((r) => ({ designerSlug: r.designer_slug, kind: r.kind, organisation: r.organisation, role: r.role, start: r.start_date, end: r.end_date, description: r.description, sourceIds: r.source_ids ?? [], verification: r.verification })),
    backend: "supabase",
  };
}

/** Loads the catalogue once per request. */
export const getCatalogue = cache(async (): Promise<Catalogue> => {
  try {
    return (await supabaseCatalogue()) ?? seedCatalogue();
  } catch (e) {
    console.error("[catalogue] unexpected error", e);
    return seedCatalogue();
  }
});

/* ───────────── Query helpers ───────────── */

export const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

export function slugify(s: string) {
  return norm(s).replace(/ /g, "-").slice(0, 80);
}

/** Simple ranked match over names/aka; accent- and case-insensitive. */
export function matchScore(query: string, candidate: string): number {
  const q = norm(query);
  const c = norm(candidate);
  if (!q || !c) return 0;
  if (q === c) return 100;
  if (c.startsWith(q)) return 80;
  const qt = q.split(" ");
  const ct = c.split(" ");
  if (qt.every((t) => ct.some((w) => w.startsWith(t)))) return 60;
  if (c.includes(q)) return 40;
  // tolerate a single typo for tokens of length >= 5
  const close = qt.filter((t) => ct.some((w) => t.length >= 5 && levenshtein(t, w) <= 1)).length;
  return close === qt.length ? 30 : 0;
}

function levenshtein(a: string, b: string) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[m][n];
}

export function searchCatalogue(cat: Catalogue, q: string, limit = 8) {
  const designers = cat.designers
    .map((d) => ({ d, s: Math.max(matchScore(q, d.name), ...(d.aka ?? []).map((a) => matchScore(q, a))) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit);
  const houses = cat.houses
    .map((h) => ({ h, s: matchScore(q, h.name) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit);
  const concepts = cat.concepts.filter((c) => matchScore(q, c.name) > 0).slice(0, 4);
  const collections = cat.collections.filter((c) => matchScore(q, c.title) >= 40).slice(0, 4);
  // Positions referencing uncurated people (e.g. Virginie Viard) are searchable too.
  const knownSlugs = new Set(cat.designers.map((d) => d.slug));
  const people = Array.from(
    new Map(
      cat.positions
        .filter((p) => !knownSlugs.has(p.designerSlug) && matchScore(q, p.designerName) >= 60)
        .map((p) => [p.designerSlug, { slug: p.designerSlug, name: p.designerName }]),
    ).values(),
  ).slice(0, 4);
  return { designers: designers.map((x) => ({ designer: x.d, score: x.s })), houses: houses.map((x) => x.h), concepts, collections, people };
}

export function positionsFor(cat: Catalogue, by: { designer?: string; house?: string }) {
  return cat.positions
    .filter((p) => (by.designer ? p.designerSlug === by.designer : true) && (by.house ? p.houseSlug === by.house : true))
    .sort((a, b) => (a.start ?? a.announced ?? "9999").localeCompare(b.start ?? b.announced ?? "9999"));
}

export function currentLeadership(cat: Catalogue, house: string) {
  return cat.positions.filter((p) => p.houseSlug === house && p.status === "current");
}

export function sourcesFor(cat: Catalogue, ids: string[]) {
  return ids.map((id) => cat.sources[id]).filter(Boolean);
}

export function designersForConcept(cat: Catalogue, concept: string) {
  return cat.designers
    .map((d) => ({ designer: d, link: d.concepts.find((c) => c.concept === concept) }))
    .filter((x): x is { designer: Designer; link: { concept: string; reason: string } } => Boolean(x.link));
}
