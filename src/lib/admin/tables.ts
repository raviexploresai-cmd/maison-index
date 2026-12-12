/** Column specs that drive the generic admin editor. Only these tables/columns can be written. */
export type ColType = "text" | "textarea" | "array" | "int" | "bool" | "json" | { enum: string[] };
export interface TableSpec {
  table: string;
  label: string;
  key: string; // primary key column used for updates
  title: string; // column shown in lists
  order: string;
  columns: Record<string, ColType>;
  required: string[];
}

const VER = { enum: ["verified", "partially_verified", "unconfirmed", "analytical_interpretation", "ai_researched_draft"] };
const STATUS = { enum: ["published", "draft", "stub", "archived"] };

export const TABLES: Record<string, TableSpec> = {
  designers: {
    table: "designers", label: "Designers", key: "slug", title: "name", order: "name", required: ["slug", "name"],
    columns: { slug: "text", name: "text", aka: "array", nationality: "text", country: "text", born: "text", died: "text", education: "array", capitals: "array", categories: "array", career_stage: { enum: ["established", "emerging", "independent", "historical"] }, period: "text", intro: "textarea", portrait: "json", source_ids: "array", verification: VER, origin: { enum: ["curated", "ai"] }, status: STATUS },
  },
  fashion_houses: {
    table: "fashion_houses", label: "Fashion houses", key: "slug", title: "name", order: "name", required: ["slug", "name"],
    columns: { slug: "text", name: "text", founders: "array", founded_year: "int", headquarters: "text", country: "text", parent_company: "text", background: "textarea", philosophy: "textarea", signature_products: "array", craftsmanship: "array", materials: "array", brand_codes: "array", notable_collaborations: "array", leadership_note: "textarea", source_ids: "array", verification: VER, status: STATUS },
  },
  designer_positions: {
    table: "designer_positions", label: "Creative leadership", key: "id", title: "role", order: "house_slug", required: ["designer_slug", "house_slug", "role", "status"],
    columns: { designer_slug: "text", house_slug: "text", role: "text", scope: { enum: ["all", "womenswear", "menswear", "haute_couture", "accessories", "ready_to_wear", "line"] }, announced: "text", start_date: "text", end_date: "text", first_collection: "text", status: { enum: ["current", "former", "announced", "founder"] }, source_ids: "array", verification: VER, verified_on: "text", note: "textarea" },
  },
  collections: {
    table: "collections", label: "Collections", key: "slug", title: "title", order: "year", required: ["slug", "title", "season", "year"],
    columns: { slug: "text", title: "text", designer_slugs: "array", house_slug: "text", season: { enum: ["Spring/Summer", "Autumn/Winter", "Resort", "Pre-Fall", "Haute Couture Spring/Summer", "Haute Couture Autumn/Winter", "Métiers d'art", "Other"] }, year: "int", fashion_week: "text", collection_type: { enum: ["ready_to_wear", "haute_couture", "menswear", "resort", "pre_fall", "other"] }, gender: { enum: ["womenswear", "menswear", "co_ed"] }, description: "textarea", inspiration: "textarea", analysis: "textarea", key_looks: "array", materials: "array", silhouettes: "array", source_ids: "array", verification: VER, status: { enum: ["published", "draft", "archived"] } },
  },
  collection_images: {
    table: "collection_images", label: "Licensed images", key: "id", title: "url", order: "collection_slug", required: ["collection_slug", "url", "source", "source_url", "licence"],
    columns: { collection_slug: "text", url: "text", source: "text", source_url: "text", photographer: "text", copyright: "text", licence: "text", attribution: "text", display_allowed: "bool", position: "int" },
  },
  iconic_works: {
    table: "iconic_works", label: "Iconic works", key: "id", title: "title", order: "designer_slug", required: ["title"],
    columns: { designer_slug: "text", house_slug: "text", title: "text", kind: "text", year: "text", relevance: "textarea", source_ids: "array", verification: VER },
  },
  collaborations: {
    table: "collaborations", label: "Collaborations", key: "id", title: "project", order: "designer_slug", required: ["project"],
    columns: { designer_slug: "text", project: "text", date: "text", personality: "text", contribution: "textarea", significance: "textarea", personal_or_studio: { enum: ["personal", "studio", "unclear"] }, source_ids: "array", verification: VER },
  },
  career_experiences: {
    table: "career_experiences", label: "Career experiences", key: "id", title: "organisation", order: "designer_slug", required: ["designer_slug", "kind"],
    columns: { designer_slug: "text", kind: { enum: ["education", "employment", "award", "label", "mentor", "achievement"] }, organisation: "text", role: "text", start_date: "text", end_date: "text", description: "textarea", source_ids: "array", verification: VER },
  },
  research_sources: {
    table: "research_sources", label: "Sources", key: "id", title: "title", order: "publisher", required: ["id", "title", "url"],
    columns: { id: "text", title: "text", publisher: "text", author: "text", published_at: "text", url: "text", source_type: { enum: ["official", "press", "runway_review", "interview", "encyclopaedia", "museum", "academic", "other"] }, accessed_at: "text" },
  },
  designer_design_languages: {
    table: "designer_design_languages", label: "Design-language links", key: "designer_slug", title: "concept_slug", order: "designer_slug", required: ["designer_slug", "concept_slug", "reason"],
    columns: { designer_slug: "text", concept_slug: "text", reason: "textarea", verification: VER },
  },
};

/** Coerces submitted form values to the column types, dropping unknown columns. */
export function coerceRow(spec: TableSpec, input: Record<string, unknown>): { row: Record<string, unknown>; error?: string } {
  const row: Record<string, unknown> = {};
  for (const [col, type] of Object.entries(spec.columns)) {
    if (!(col in input)) continue;
    const v = input[col];
    if (type === "array") row[col] = Array.isArray(v) ? v.map(String) : String(v ?? "").split(/\n|,(?![^(]*\))/).map((s) => s.trim()).filter(Boolean);
    else if (type === "int") row[col] = v === "" || v == null ? null : Number.parseInt(String(v), 10);
    else if (type === "bool") row[col] = v === true || v === "true" || v === "on";
    else if (type === "json") {
      if (v === "" || v == null) row[col] = null;
      else if (typeof v === "string") {
        try {
          row[col] = JSON.parse(v);
        } catch {
          return { row, error: `${col} must be valid JSON.` };
        }
      } else row[col] = v;
    } else if (typeof type === "object") {
      if (v === "" || v == null) row[col] = null;
      else if (!type.enum.includes(String(v))) return { row, error: `${col} must be one of: ${type.enum.join(", ")}` };
      else row[col] = String(v);
    } else row[col] = v === "" ? null : String(v);
  }
  for (const r of spec.required) if (row[r] == null || row[r] === "") return { row, error: `${r} is required.` };
  return { row };
}
