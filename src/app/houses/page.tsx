import type { Metadata } from "next";
import { Suspense } from "react";
import { HouseCard } from "@/components/cards";
import { FilterForm } from "@/components/FilterForm";
import { Container, Empty, PageHeader } from "@/components/ui";
import { getCatalogue, matchScore } from "@/lib/data/catalogue";

export const metadata: Metadata = { title: "Fashion houses" };
export const dynamic = "force-dynamic";

export default async function Houses({ searchParams }: PageProps<"/houses">) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const cat = await getCatalogue();
  const q = get("q"), country = get("country"), era = get("era"), group = get("group"), sort = get("sort") || "name";
  let list = cat.houses.filter((h) => {
    if (country && h.country !== country) return false;
    if (group && !(h.parentCompany ?? "Independent").includes(group)) return false;
    if (era && h.foundedYear) {
      const [a, b] = era.split("-").map(Number);
      if (h.foundedYear < a || h.foundedYear > b) return false;
    }
    if (q && matchScore(q, h.name) < 40 && !h.background.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });
  list = list.sort((a, b) => (sort === "founded" ? (a.foundedYear ?? 9999) - (b.foundedYear ?? 9999) : a.name.localeCompare(b.name)));
  const countries = Array.from(new Set(cat.houses.map((h) => h.country))).sort();
  const groups = ["LVMH", "Kering", "Prada Group", "OTB", "Richemont", "Puig", "Mayhoola", "Capri", "PVH", "Tapestry"].filter((g) => cat.houses.some((h) => h.parentCompany?.includes(g)));
  return (
    <>
      <PageHeader kicker="Fashion houses" title={<>Houses &amp; their <em>authors</em></>}>
        {cat.houses.length} houses with founding history, brand codes, craftsmanship and every creative director on record.
      </PageHeader>
      <Container>
        <div className="border-y border-stone/70 py-8">
          <Suspense>
            <FilterForm
              action="/houses"
              search="House name or keyword"
              filters={[
                { name: "country", label: "Country", options: countries.map((c) => ({ value: c, label: c })) },
                { name: "era", label: "Founded", options: [["1800-1899", "19th century"], ["1900-1945", "1900–1945"], ["1946-1979", "1946–1979"], ["1980-1999", "1980–1999"], ["2000-2100", "2000 onwards"]].map(([value, label]) => ({ value, label })) },
                { name: "group", label: "Group", options: groups.map((g) => ({ value: g, label: g })) },
                { name: "sort", label: "Sort", options: [{ value: "name", label: "Name" }, { value: "founded", label: "Year founded" }] },
              ]}
            />
          </Suspense>
        </div>
        <p className="label mt-8">{list.length} houses</p>
        {list.length ? (
          <div className="mt-8 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((h) => (
              <HouseCard key={h.slug} h={h} cat={cat} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <Empty>No houses match these filters.</Empty>
          </div>
        )}
      </Container>
    </>
  );
}
