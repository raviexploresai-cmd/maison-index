import type { Metadata } from "next";
import { Suspense } from "react";
import { CollectionCard } from "@/components/cards";
import { FilterForm } from "@/components/FilterForm";
import { Container, Empty, PageHeader } from "@/components/ui";
import { getCatalogue, matchScore } from "@/lib/data/catalogue";

export const metadata: Metadata = { title: "Runway archive" };
export const dynamic = "force-dynamic";

export default async function Runway({ searchParams }: PageProps<"/runway">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const cat = await getCatalogue();
  const f = { q: get("q"), designer: get("designer"), house: get("house"), season: get("season"), year: get("year"), type: get("type"), gender: get("gender"), week: get("week") };
  const list = cat.collections
    .filter((c) => {
      if (f.designer && !c.designerSlugs.includes(f.designer)) return false;
      if (f.house && c.houseSlug !== f.house) return false;
      if (f.season && c.season !== f.season) return false;
      if (f.year && String(c.year) !== f.year) return false;
      if (f.type && c.type !== f.type) return false;
      if (f.gender && c.gender !== f.gender) return false;
      if (f.week && !(c.fashionWeek ?? "").toLowerCase().includes(f.week.toLowerCase())) return false;
      if (f.q && matchScore(f.q, c.title) < 40 && !c.description.toLowerCase().includes(f.q.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => b.year - a.year);
  const designerOpts = Array.from(new Set(cat.collections.flatMap((c) => c.designerSlugs))).map((s) => ({ value: s, label: cat.designers.find((d) => d.slug === s)?.name ?? cat.positions.find((p) => p.designerSlug === s)?.designerName ?? s })).sort((a, b) => a.label.localeCompare(b.label));
  const houseOpts = Array.from(new Set(cat.collections.map((c) => c.houseSlug))).map((s) => ({ value: s, label: cat.houses.find((h) => h.slug === s)?.name ?? s })).sort((a, b) => a.label.localeCompare(b.label));
  const uniq = (xs: string[]) => Array.from(new Set(xs)).filter(Boolean);
  return (
    <>
      <PageHeader kicker="Runway archive" title={<>Collections, <em>documented</em></>}>
        From the New Look to this season. Each collection records season, fashion week, inspiration, key looks, materials and silhouettes with sources. Runway imagery appears only when a display licence has been added by an editor; otherwise the archive links to the original coverage.
      </PageHeader>
      <Container>
        <div className="border-y border-stone/70 py-8">
          <Suspense>
            <FilterForm
              action="/runway"
              search="Title or keyword"
              filters={[
                { name: "designer", label: "Designer", options: designerOpts },
                { name: "house", label: "Fashion house", options: houseOpts },
                { name: "season", label: "Season", options: uniq(cat.collections.map((c) => c.season)).map((v) => ({ value: v, label: v })) },
                { name: "year", label: "Year", options: uniq(cat.collections.map((c) => String(c.year))).sort().reverse().map((v) => ({ value: v, label: v })) },
                { name: "type", label: "Collection type", options: [["ready_to_wear", "Ready-to-wear"], ["haute_couture", "Haute couture"], ["menswear", "Menswear"], ["resort", "Resort"], ["pre_fall", "Pre-fall"], ["other", "Other"]].map(([value, label]) => ({ value, label })) },
                { name: "gender", label: "Womenswear / menswear", options: [["womenswear", "Womenswear"], ["menswear", "Menswear"], ["co_ed", "Co-ed"]].map(([value, label]) => ({ value, label })) },
                { name: "week", label: "Fashion week", options: ["Paris", "Milan", "London", "New York", "Tokyo"].map((v) => ({ value: v, label: v })) },
              ]}
            />
          </Suspense>
        </div>
        <p className="label mt-8">{list.length} collections</p>
        {list.length ? (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-14 md:grid-cols-3 lg:grid-cols-4">
            {list.map((c) => (
              <CollectionCard key={c.slug} c={c} cat={cat} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <Empty>No collections match these filters.</Empty>
          </div>
        )}
      </Container>
    </>
  );
}
