import type { Metadata } from "next";
import { Suspense } from "react";
import { TimelineExplorer, type TLPosition } from "@/components/TimelineExplorer";
import { Container, PageHeader } from "@/components/ui";
import { getCatalogue } from "@/lib/data/catalogue";

export const metadata: Metadata = { title: "Creative timelines" };
export const dynamic = "force-dynamic";

export default async function Timelines({ searchParams }: PageProps<"/timelines">) {
  const sp = await searchParams;
  const cat = await getCatalogue();
  const mode = typeof sp.designers === "string" || sp.mode === "designers" ? "designers" : "houses";
  const raw = typeof sp[mode] === "string" ? (sp[mode] as string) : mode === "houses" ? "dior,chanel,balenciaga,gucci" : "";
  const initial = raw.split(",").filter(Boolean);
  const curated = new Set(cat.designers.map((d) => d.slug));
  const positions: TLPosition[] = cat.positions.map((p) => ({
    designerSlug: p.designerSlug, designerName: p.designerName, houseSlug: p.houseSlug, role: p.role, scope: p.scope,
    announced: p.announced ?? null, start: p.start ?? null, end: p.end ?? null, firstCollection: p.firstCollection ?? null,
    status: p.status, verification: p.verification, note: p.note ?? null,
    sources: p.sourceIds.map((id) => cat.sources[id]).filter(Boolean).map((s) => ({ title: s.title, url: s.url })),
    curated: curated.has(p.designerSlug),
  }));
  const designerSlugs = Array.from(new Set(cat.positions.map((p) => p.designerSlug)));
  const designers = designerSlugs.map((s) => ({ slug: s, name: cat.positions.find((p) => p.designerSlug === s)!.designerName })).sort((a, b) => a.name.localeCompare(b.name));
  const houses = [...cat.houses].sort((a, b) => a.name.localeCompare(b.name)).map((h) => ({ slug: h.slug, name: h.name }));
  return (
    <>
      <PageHeader kicker="Creative timelines" title={<>Leadership over <em>time</em></>}>
        Compare who led each house, and when. Appointment announcements, effective start dates, departures and first collections are recorded separately, because they rarely coincide. Select any bar for its dates and sources.
      </PageHeader>
      <Container>
        <Suspense>
          <TimelineExplorer houses={houses} designers={designers} positions={positions} initialHouses={initial} initialMode={mode} />
        </Suspense>
      </Container>
    </>
  );
}
