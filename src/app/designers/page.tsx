import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DesignerCard } from "@/components/cards";
import { FilterForm } from "@/components/FilterForm";
import { Container, Empty, PageHeader } from "@/components/ui";
import { getCatalogue, matchScore } from "@/lib/data/catalogue";
import { CATEGORY_LABEL } from "@/lib/format";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "Discover designers" };
export const dynamic = "force-dynamic";

const uniq = (xs: string[]) => Array.from(new Set(xs.filter(Boolean))).sort((a, b) => a.localeCompare(b));

/** "1990s" matches a designer whose documented period overlaps that decade. */
function periodMatches(period: string, born: string | null | undefined, decade: string) {
  const start = Number(decade.slice(0, 4));
  const years = (period.match(/\d{4}/g) ?? []).map(Number);
  const decades = (period.match(/(\d{4})s/g) ?? []).map((x) => Number(x.slice(0, 4)));
  const from = Math.min(...years, ...decades);
  const toPresent = /present/i.test(period);
  const to = toPresent ? 9999 : Math.max(...years.map((y) => y), ...decades.map((d) => d + 9));
  if (!Number.isFinite(from)) return false;
  return from <= start + 9 && to >= start;
}

export default async function Designers({ searchParams }: PageProps<"/designers">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const cat = await getCatalogue();
  const f = { q: get("q"), country: get("country"), nationality: get("nationality"), capital: get("capital"), philosophy: get("philosophy"), house: get("house"), stage: get("stage"), category: get("category"), period: get("period") };

  let list = cat.designers.filter((d) => {
    if (f.country && d.country !== f.country) return false;
    if (f.nationality && !d.nationality.split("/").map((s) => s.trim()).includes(f.nationality)) return false;
    if (f.capital && !d.capitals.includes(f.capital)) return false;
    if (f.philosophy && !d.concepts.some((c) => c.concept === f.philosophy)) return false;
    if (f.house && !cat.positions.some((p) => p.designerSlug === d.slug && p.houseSlug === f.house)) return false;
    if (f.stage && d.careerStage !== f.stage) return false;
    if (f.category && !d.categories.includes(f.category as Category)) return false;
    if (f.period && !periodMatches(d.period, d.born, f.period)) return false;
    if (f.q && Math.max(matchScore(f.q, d.name), ...(d.aka ?? []).map((a) => matchScore(f.q, a))) < 40 && !d.intro.toLowerCase().includes(f.q.toLowerCase())) return false;
    return true;
  });
  list = list.sort((a, b) => a.name.split(" ").slice(-1)[0].localeCompare(b.name.split(" ").slice(-1)[0]));

  const filters = [
    { name: "country", label: "Country", options: uniq(cat.designers.map((d) => d.country)).map((v) => ({ value: v, label: v })) },
    { name: "nationality", label: "Nationality", options: uniq(cat.designers.flatMap((d) => d.nationality.split("/").map((s) => s.trim()))).map((v) => ({ value: v, label: v })) },
    { name: "capital", label: "Fashion capital", options: uniq(cat.designers.flatMap((d) => d.capitals)).map((v) => ({ value: v, label: v })) },
    { name: "philosophy", label: "Design philosophy", options: cat.concepts.map((c) => ({ value: c.slug, label: c.name })) },
    { name: "house", label: "Fashion house", options: [...cat.houses].sort((a, b) => a.name.localeCompare(b.name)).map((h) => ({ value: h.slug, label: h.name })) },
    { name: "stage", label: "Career stage", options: [{ value: "established", label: "Established" }, { value: "independent", label: "Independent" }, { value: "emerging", label: "Emerging" }, { value: "historical", label: "Historical" }] },
    { name: "category", label: "Category", options: Object.entries(CATEGORY_LABEL).map(([value, label]) => ({ value, label })) },
    { name: "period", label: "Period", options: ["1900s", "1910s", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"].map((v) => ({ value: v, label: v })) },
  ];

  return (
    <>
      <PageHeader kicker="Discover designers" title={<>The designer <em>register</em></>}>
        {cat.designers.length} designers, from the founders of couture to this season’s new appointments. Filter by country, capital, philosophy, house, career stage, category or era. Anyone missing can be researched with AI.
      </PageHeader>
      <Container>
        <div className="border-y border-stone/70 py-8">
          <Suspense>
            <FilterForm action="/designers" filters={filters} search="Name or keyword" />
          </Suspense>
        </div>
        <p className="label mt-8">{list.length} result{list.length === 1 ? "" : "s"}</p>
        {list.length ? (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-3 lg:grid-cols-4">
            {list.map((d, i) => (
              <DesignerCard key={d.slug} d={d} cat={cat} dark={i % 4 === 1 || i % 4 === 2} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <Empty>
              No designers match these filters.{" "}
              {f.q && (
                <Link className="link-underline text-ink" href={`/research?q=${encodeURIComponent(f.q)}`}>
                  Research “{f.q}” with AI
                </Link>
              )}
            </Empty>
          </div>
        )}
      </Container>
    </>
  );
}
