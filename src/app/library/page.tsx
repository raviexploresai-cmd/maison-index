import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader, StatusBadge } from "@/components/ui";
import { getCatalogue } from "@/lib/data/catalogue";
import { listProfiles } from "@/lib/data/store";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Research library" };
export const dynamic = "force-dynamic";

export default async function Library({ searchParams }: PageProps<"/library">) {
  const sp = await searchParams;
  const tab = sp.tab === "sources" ? "sources" : "studies";
  const cat = await getCatalogue();
  const [approved, pending] = await Promise.all([listProfiles("approved", 200), listProfiles("pending", 200)]);
  const studies = [...approved, ...pending].sort((a, b) => b.researchedAt.localeCompare(a.researchedAt));
  const sources = Object.values(cat.sources);
  const byType = sources.reduce<Record<string, number>>((a, s) => ((a[s.type] = (a[s.type] ?? 0) + 1), a), {});
  const q = typeof sp.q === "string" ? sp.q.toLowerCase() : "";
  const shownSources = sources.filter((s) => !q || s.title.toLowerCase().includes(q) || s.publisher.toLowerCase().includes(q)).sort((a, b) => a.publisher.localeCompare(b.publisher)).slice(0, 400);
  return (
    <>
      <PageHeader kicker="Research library" title={<>Studies &amp; <em>sources</em></>}>
        Every AI designer study saved on the platform, and the register of sources behind the curated archive. AI studies stay marked as drafts until an editor reviews them.
      </PageHeader>
      <Container>
        <div className="mb-10 flex gap-3 border-b border-stone/70 pb-4">
          <Link href="/library" className={`chip ${tab === "studies" ? "chip-active" : ""}`}>Designer studies ({studies.length})</Link>
          <Link href="/library?tab=sources" className={`chip ${tab === "sources" ? "chip-active" : ""}`}>Source register ({sources.length})</Link>
          <Link href="/methodology" className="chip">Methodology</Link>
        </div>
        {tab === "studies" ? (
          studies.length ? (
            <ul className="divide-y divide-stone/70 border-y border-stone/70">
              {studies.map((p) => (
                <li key={p.id}>
                  <Link href={`/designers/${p.designerSlug}?profile=${p.id}`} className="group grid gap-3 py-6 md:grid-cols-12 md:items-baseline">
                    <span className="font-serif text-3xl text-ink group-hover:text-bronze md:col-span-4">{p.subjectName}</span>
                    <span className="label md:col-span-3">{p.mode} study · {fmtDate(p.researchedAt.slice(0, 10))}</span>
                    <span className="text-sm text-greige md:col-span-3">{p.sources.length} sources · {p.citationReport.valid}/{p.citationReport.total} citations valid</span>
                    <span className="md:col-span-2 md:text-right">{p.reviewState === "approved" ? <StatusBadge status="verified" /> : <StatusBadge status="ai_researched_draft" />}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="border border-dashed border-stone px-6 py-14 text-center">
              <p className="font-serif text-3xl">No AI studies yet.</p>
              <p className="mx-auto mt-3 max-w-md text-sm text-greige">Studies appear here once someone researches a designer. Every curated designer already has a structured record built from the verified register.</p>
              <Link href="/research" className="btn-primary mt-6">Start a study</Link>
            </div>
          )
        ) : (
          <>
            <div className="mb-8 flex flex-wrap gap-6 text-sm text-greige">
              {Object.entries(byType).map(([t, n]) => (
                <span key={t}><span className="font-serif text-2xl text-ink">{n}</span> {t.replace("_", " ")}</span>
              ))}
            </div>
            <form className="mb-6 max-w-md"><input name="q" defaultValue={q} placeholder="Filter by title or publisher" className="field" /><input type="hidden" name="tab" value="sources" /></form>
            <ul className="divide-y divide-stone/60 border-y border-stone/60 text-[0.85rem]">
              {shownSources.map((s) => (
                <li key={s.id} className="grid gap-1 py-3 md:grid-cols-12">
                  <span className="text-greige md:col-span-3">{s.publisher}</span>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline text-ink md:col-span-7">{s.title}</a>
                  <span className="text-[0.75rem] text-taupe md:col-span-2 md:text-right">{s.type.replace("_", " ")} · {s.publishedAt ?? "n.d."}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>
    </>
  );
}
