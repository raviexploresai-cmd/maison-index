import type { Metadata } from "next";
import Link from "next/link";
import { GlobalSearch } from "@/components/GlobalSearch";
import { Container, PageHeader } from "@/components/ui";
import { getCatalogue, searchCatalogue } from "@/lib/data/catalogue";

export const metadata: Metadata = { title: "Search" };
export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 120) : "";
  const cat = await getCatalogue();
  const r = q.length >= 2 ? searchCatalogue(cat, q, 12) : null;
  const total = r ? r.designers.length + r.houses.length + r.concepts.length + r.collections.length + r.people.length : 0;
  const strong = r?.designers.find((x) => x.score >= 90);

  return (
    <>
      <PageHeader kicker="Search" title={q ? <>“{q}”</> : "Search the archive"}>
        {q ? `${total} result${total === 1 ? "" : "s"} in the archive.` : "Designers, creative directors, fashion houses, collections and design concepts."}
      </PageHeader>
      <Container className="space-y-14">
        <div className="max-w-2xl">
          <GlobalSearch autoFocus={!q} />
        </div>
        {r && (
          <>
            {/* Never a dead end: always offer AI research. */}
            <div className="flex flex-col gap-4 border border-stone/70 bg-ivory p-6 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="label">{strong ? "Saved profile found" : total ? "Not who you meant?" : "Not in the archive yet"}</p>
                <p className="mt-2 max-w-xl text-sm text-charcoal">
                  {strong
                    ? `${strong.designer.name} already has a profile. You can open it, or refresh it with new AI research.`
                    : `ATELIER ATLAS can research “${q}” across official, press, museum and academic sources and build a cited ten-section profile.`}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {strong && (
                  <Link href={`/designers/${strong.designer.slug}`} className="btn-ghost py-2">
                    Open profile
                  </Link>
                )}
                <Link href={strong ? `/research?q=${encodeURIComponent(strong.designer.name)}&slug=${strong.designer.slug}&refresh=1` : `/research?q=${encodeURIComponent(q)}`} className="btn-primary py-2">
                  {strong ? "Refresh with AI" : "Research with AI"}
                </Link>
              </div>
            </div>

            {r.designers.length > 0 && (
              <Group label="Designers">
                {r.designers.map(({ designer: d }) => (
                  <Row key={d.slug} href={`/designers/${d.slug}`} title={d.name} meta={[d.nationality, d.period, d.origin === "ai" ? "AI-researched draft" : null].filter(Boolean).join(" · ")} body={d.intro} />
                ))}
              </Group>
            )}
            {r.people.length > 0 && (
              <Group label="People in leadership records">
                {r.people.map((p) => (
                  <Row key={p.slug} href={`/designers/${p.slug}`} title={p.name} meta="Leadership record · no full profile yet" />
                ))}
              </Group>
            )}
            {r.houses.length > 0 && (
              <Group label="Fashion houses">
                {r.houses.map((h) => (
                  <Row key={h.slug} href={`/houses/${h.slug}`} title={h.name} meta={[h.foundedYear, h.headquarters].filter(Boolean).join(" · ")} body={h.philosophy} />
                ))}
              </Group>
            )}
            {r.collections.length > 0 && (
              <Group label="Collections">
                {r.collections.map((c) => (
                  <Row key={c.slug} href={`/runway/${c.slug}`} title={c.title} meta={`${c.season} ${c.year}`} />
                ))}
              </Group>
            )}
            {r.concepts.length > 0 && (
              <Group label="Design language">
                {r.concepts.map((c) => (
                  <Row key={c.slug} href={`/design-language/${c.slug}`} title={c.name} body={c.definition} />
                ))}
              </Group>
            )}
          </>
        )}
      </Container>
    </>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <p className="label mb-4">{label}</p>
      <ul className="divide-y divide-stone/70 border-y border-stone/70">{children}</ul>
    </section>
  );
}

function Row({ href, title, meta, body }: { href: string; title: string; meta?: string; body?: string }) {
  return (
    <li>
      <Link href={href} className="group grid gap-2 py-5 md:grid-cols-12">
        <span className="font-serif text-2xl text-ink group-hover:text-bronze md:col-span-4">{title}</span>
        <span className="text-[0.75rem] uppercase tracking-[0.12em] text-greige md:col-span-3">{meta}</span>
        {body && <span className="line-clamp-2 text-sm text-greige md:col-span-5">{body}</span>}
      </Link>
    </li>
  );
}
