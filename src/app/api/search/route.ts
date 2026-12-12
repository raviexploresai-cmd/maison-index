import { NextResponse } from "next/server";
import { getCatalogue, searchCatalogue } from "@/lib/data/catalogue";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 2) return NextResponse.json({ designers: [], houses: [], concepts: [], collections: [], people: [] });
  const cat = await getCatalogue();
  const r = searchCatalogue(cat, q, 6);
  return NextResponse.json({
    designers: r.designers.map(({ designer: d, score }) => ({ slug: d.slug, name: d.name, origin: d.origin, period: d.period, nationality: d.nationality, score })),
    houses: r.houses.map((h) => ({ slug: h.slug, name: h.name, foundedYear: h.foundedYear, country: h.country })),
    concepts: r.concepts.map((c) => ({ slug: c.slug, name: c.name })),
    collections: r.collections.map((c) => ({ slug: c.slug, title: c.title, year: c.year, houseSlug: c.houseSlug })),
    people: r.people,
  });
}
