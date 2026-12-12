import { describe, expect, it } from "vitest";
import { coerceRow, TABLES } from "@/lib/admin/tables";
import { matchScore, searchCatalogue, type Catalogue } from "@/lib/data/catalogue";
import { fmtDate } from "@/lib/format";
import { curatedSections } from "@/lib/profile/curated";
import { harvest } from "@/lib/research/providers";
import { validate } from "@/lib/research/pipeline";
import { SECTIONS, type Synthesis } from "@/lib/research/schema";
import { SourceRegistry } from "@/lib/research/sources";
import { COLLECTIONS } from "@/lib/seed/collections";
import { CONCEPTS } from "@/lib/seed/concepts";
import { DESIGNERS } from "@/lib/seed/designers";
import { HOUSES } from "@/lib/seed/houses";
import { POSITIONS } from "@/lib/seed/positions";
import { SOURCES } from "@/lib/seed/sources";

const cat: Catalogue = {
  designers: DESIGNERS, houses: HOUSES, positions: POSITIONS, collections: COLLECTIONS, concepts: CONCEPTS,
  sources: Object.fromEntries(SOURCES.map((s) => [s.id, s])), works: [], collaborations: [], careers: [], backend: "seed",
};

describe("search", () => {
  it("matches accents, case and typos (TEST 1–2)", () => {
    expect(matchScore("nicolas ghesquiere", "Nicolas Ghesquière")).toBe(100);
    expect(matchScore("galiano", "John Galliano")).toBeGreaterThan(0);
    expect(matchScore("zzzz", "John Galliano")).toBe(0);
  });
  it("finds designers, houses and uncurated people", () => {
    const r = searchCatalogue(cat, "Chanel");
    expect(r.houses[0].slug).toBe("chanel");
    expect(searchCatalogue(cat, "Virginie Viard").people.map((p) => p.slug)).toContain("virginie-viard");
  });
});

describe("dataset integrity", () => {
  it("has the expected scale", () => {
    expect(HOUSES.length).toBeGreaterThanOrEqual(50);
    expect(DESIGNERS.length).toBeGreaterThanOrEqual(75);
    expect(CONCEPTS.length).toBe(15);
  });
  it("every reference resolves", () => {
    const ids = new Set(SOURCES.map((s) => s.id));
    const houses = new Set(HOUSES.map((h) => h.slug));
    for (const x of [...DESIGNERS, ...HOUSES, ...POSITIONS, ...COLLECTIONS]) for (const id of x.sourceIds) expect(ids.has(id), id).toBe(true);
    for (const p of POSITIONS) expect(houses.has(p.houseSlug), p.houseSlug).toBe(true);
    for (const d of DESIGNERS) expect(d.sourceIds.length, d.slug).toBeGreaterThan(0);
  });
  it("current positions carry sources and a verification date (TEST 4)", () => {
    for (const p of POSITIONS.filter((x) => x.status === "current")) {
      expect(p.sourceIds.length).toBeGreaterThan(0);
      expect(p.verifiedOn).toBeTruthy();
    }
  });
  it("slugs are unique", () => {
    expect(new Set(DESIGNERS.map((d) => d.slug)).size).toBe(DESIGNERS.length);
    expect(new Set(HOUSES.map((d) => d.slug)).size).toBe(HOUSES.length);
  });
});

describe("profiles", () => {
  it("curated records always have the ten sections in order (TEST 5)", () => {
    for (const d of DESIGNERS.slice(0, 20)) {
      const { sections } = curatedSections(d, cat);
      expect(sections.map((s) => s.key)).toEqual(SECTIONS.map((s) => s.key));
    }
  });
});

describe("citation validation (TEST 6–7)", () => {
  const sources = [
    { id: "S1", title: "Official", publisher: "House", url: "https://house.com/a", type: "official" as const, accessedAt: "2026-12-12" },
    { id: "S2", title: "Review", publisher: "Vogue", url: "https://vogue.com/b", type: "runway_review" as const, accessedAt: "2026-12-12" },
  ];
  const syn: Synthesis = {
    identity: { fullName: "Test Designer", isFashionDesigner: true, nationality: "", country: "", born: "", died: "", education: [], capitals: [], categories: [], careerStage: "established", period: "", intro: "" },
    sections: [
      { key: "identity", summary: "x", claims: [{ text: "Supported", status: "verified", sourceIds: ["S1"] }, { text: "Fabricated cite", status: "verified", sourceIds: ["S99"] }], fields: [], items: [], missing: [] },
    ],
    contradictions: [],
    researchGaps: [],
  };
  it("removes citations to sources that were not retrieved and downgrades the claim", () => {
    const r = validate(syn, sources);
    const claims = r.sections[0].claims;
    expect(claims[0].status).toBe("verified");
    expect(claims[1].sourceIds).toEqual([]);
    expect(claims[1].status).toBe("unconfirmed");
    expect(r.report.removed).toBe(1);
  });
  it("produces all ten sections, missing ones say so", () => {
    const r = validate(syn, sources);
    expect(r.sections.map((s) => s.key)).toEqual(SECTIONS.map((s) => s.key));
    expect(r.sections.find((s) => s.key === "present")!.summary).toBe("Reliable information not found.");
    expect(r.usedSources.map((s) => s.id)).toEqual(["S1"]);
  });
});

describe("source harvesting", () => {
  it("only registers URLs returned by tools", () => {
    const reg = new SourceRegistry("2026-12-12");
    const text = harvest(
      [
        { type: "web_search_tool_result", content: [{ type: "web_search_result", url: "https://www.vogue.com/x?utm_source=a", title: "X" }] },
        { type: "text", text: "Fact.", citations: [{ url: "https://www.vogue.com/x", title: "X" }] },
      ],
      reg,
    );
    expect(reg.all()).toHaveLength(1);
    expect(text).toContain("[S1]");
  });
});

describe("helpers", () => {
  it("formats partial dates without inventing precision", () => {
    expect(fmtDate("2025")).toBe("2025");
    expect(fmtDate("2025-03")).toBe("March 2025");
    expect(fmtDate("2025-03-13")).toBe("13 March 2025");
  });
  it("admin rows are validated", () => {
    expect(coerceRow(TABLES.designer_positions, { designer_slug: "a", house_slug: "b", role: "CD", status: "bogus" }).error).toBeTruthy();
    const ok = coerceRow(TABLES.fashion_houses, { slug: "x", name: "X", founders: "A\nB", founded_year: "1900" });
    expect(ok.row.founders).toEqual(["A", "B"]);
    expect(ok.row.founded_year).toBe(1900);
  });
});
