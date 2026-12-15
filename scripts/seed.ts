/**
 * Loads the bundled, sourced dataset into Supabase (idempotent upserts).
 *   npm run db:seed
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (in .env.local or the environment).
 * Curated rows are upserted by slug; AI-researched rows and admin-added rows are left alone.
 */
import { createClient } from "@supabase/supabase-js";
import { COLLECTIONS } from "../src/lib/seed/collections";
import { CONCEPTS } from "../src/lib/seed/concepts";
import { DESIGNERS } from "../src/lib/seed/designers";
import { HOUSES } from "../src/lib/seed/houses";
import { POSITIONS } from "../src/lib/seed/positions";
import { normalizeSupabaseUrl } from "../src/lib/supabase/url";
import { SOURCES } from "../src/lib/seed/sources";

const url = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY. Add them to .env.local first.");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function upsert(table: string, rows: Record<string, unknown>[], onConflict: string) {
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await db.from(table).upsert(rows.slice(i, i + 200), { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  console.log(`✓ ${table}: ${rows.length}`);
}

async function main() {
  await upsert("research_sources", SOURCES.map((s) => ({ id: s.id, title: s.title, publisher: s.publisher, author: s.author ?? null, published_at: s.publishedAt ?? null, url: s.url, source_type: s.type, accessed_at: s.accessedAt })), "id");

  await upsert("fashion_houses", HOUSES.map((h) => ({
    slug: h.slug, name: h.name, founders: h.founders, founded_year: h.foundedYear, headquarters: h.headquarters, country: h.country,
    parent_company: h.parentCompany ?? null, background: h.background, philosophy: h.philosophy, signature_products: h.signatureProducts,
    craftsmanship: h.craftsmanship, materials: h.materials, brand_codes: h.brandCodes, notable_collaborations: h.notableCollaborations,
    leadership_note: h.leadershipNote ?? null, source_ids: h.sourceIds, verification: h.verification, status: "published", updated_at: new Date().toISOString(),
  })), "slug");

  await upsert("design_languages", CONCEPTS.map((c) => ({
    slug: c.slug, name: c.name, definition: c.definition, history: c.history, characteristics: c.characteristics, materials: c.materials,
    silhouettes: c.silhouettes, construction: c.construction, houses: c.houses, collections: c.collections, further_reading: c.furtherReading,
  })), "slug");

  const curated = DESIGNERS.map((d) => ({
    slug: d.slug, name: d.name, aka: d.aka ?? [], nationality: d.nationality, country: d.country, born: d.born ?? null, died: d.died ?? null,
    education: d.education, capitals: d.capitals, categories: d.categories, career_stage: d.careerStage, period: d.period, intro: d.intro,
    portrait: d.portrait ?? null, source_ids: d.sourceIds, verification: d.verification, origin: "curated", status: "published", updated_at: new Date().toISOString(),
  }));
  // People named in leadership records without a curated profile become "stub" rows (needed for the foreign key).
  const known = new Set(DESIGNERS.map((d) => d.slug));
  const stubs = Array.from(new Map(POSITIONS.filter((p) => !known.has(p.designerSlug)).map((p) => [p.designerSlug, p.designerName])).entries()).map(([slug, name]) => ({
    slug, name, origin: "curated", status: "stub", verification: "partially_verified", intro: "", source_ids: [],
  }));
  // Do not downgrade a stub that an admin has since published.
  const { data: existing } = await db.from("designers").select("slug,status").in("slug", stubs.map((s) => s.slug));
  const published = new Set((existing ?? []).filter((r) => r.status !== "stub").map((r) => r.slug));
  await upsert("designers", [...curated, ...stubs.filter((s) => !published.has(s.slug))], "slug");

  await upsert("designer_design_languages", DESIGNERS.flatMap((d) => d.concepts.map((c) => ({ designer_slug: d.slug, concept_slug: c.concept, reason: c.reason, verification: "analytical_interpretation" }))), "designer_slug,concept_slug");

  // Positions have no natural slug: replace the curated set for each (designer, house, role, start) key.
  await upsert("designer_positions", POSITIONS.map((p) => ({
    designer_slug: p.designerSlug, house_slug: p.houseSlug, role: p.role, scope: p.scope, announced: p.announced ?? null, start_date: p.start ?? null,
    end_date: p.end ?? null, first_collection: p.firstCollection ?? null, status: p.status, source_ids: p.sourceIds, verification: p.verification,
    verified_on: p.verifiedOn ?? null, note: p.note ?? null, updated_at: new Date().toISOString(),
  })), "designer_slug,house_slug,role,start_date");

  await upsert("collections", COLLECTIONS.map((c) => ({
    slug: c.slug, title: c.title, designer_slugs: c.designerSlugs, house_slug: c.houseSlug, season: c.season, year: c.year, fashion_week: c.fashionWeek ?? null,
    collection_type: c.type, gender: c.gender, description: c.description, inspiration: c.inspiration ?? null, analysis: c.analysis ?? null,
    key_looks: c.keyLooks, materials: c.materials, silhouettes: c.silhouettes, source_ids: c.sourceIds, verification: c.verification, status: "published", updated_at: new Date().toISOString(),
  })), "slug");

  console.log("Seed complete.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
