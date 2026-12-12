import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionCard } from "@/components/cards";
import { Container, SourceList, StatusBadge } from "@/components/ui";
import { WorkspaceActions } from "@/components/WorkspaceActions";
import { getUser } from "@/lib/auth";
import { getCatalogue, positionsFor, sourcesFor } from "@/lib/data/catalogue";
import { hasSupabase } from "@/lib/env";
import { SCOPE_LABEL, fmtDate } from "@/lib/format";
import { bookmarkFor } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/houses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const h = (await getCatalogue()).houses.find((x) => x.slug === slug);
  return { title: h?.name ?? "House" };
}

export default async function HousePage({ params }: PageProps<"/houses/[slug]">) {
  const { slug } = await params;
  const cat = await getCatalogue();
  const h = cat.houses.find((x) => x.slug === slug);
  if (!h) notFound();
  const user = await getUser();
  const bookmark = user ? await bookmarkFor("house", slug) : null;
  const positions = positionsFor(cat, { house: slug });
  const current = positions.filter((p) => p.status === "current" || p.status === "announced");
  const collections = cat.collections.filter((c) => c.houseSlug === slug).sort((a, b) => b.year - a.year);
  const sources = sourcesFor(cat, Array.from(new Set([...h.sourceIds, ...positions.flatMap((p) => p.sourceIds)])));
  const concepts = cat.concepts.filter((c) => c.houses.includes(slug));
  const curated = new Set(cat.designers.map((d) => d.slug));
  const list = (label: string, xs: string[]) =>
    xs.length ? (
      <div>
        <p className="label mb-3">{label}</p>
        <ul className="space-y-1.5 text-[0.92rem]">
          {xs.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <>
      <section className="pleats grain relative border-b border-stone/70">
        <Container className="relative z-10 py-16 md:py-24">
          <div className="flex flex-wrap items-center gap-3">
            <p className="label text-charcoal">
              Founded {h.foundedYear ?? "—"} · {h.headquarters}
            </p>
            <StatusBadge status={h.verification} />
          </div>
          <h1 className="display rise mt-5 text-7xl md:text-9xl">{h.name}</h1>
          <p className="mt-6 max-w-2xl text-[1.02rem] leading-relaxed text-charcoal">{h.philosophy}</p>
          <div className="mt-8">
            <WorkspaceActions signedIn={Boolean(user)} enabled={hasSupabase()} targetType="house" targetId={slug} label={h.name} initial={bookmark} returnTo={`/houses/${slug}`} />
          </div>
        </Container>
      </section>

      <Container className="grid gap-16 pt-16 lg:grid-cols-12">
        <div className="space-y-16 lg:col-span-8">
          <section>
            <p className="label mb-5">Current creative leadership</p>
            {h.leadershipNote && <p className="mb-5 border-l-2 border-unconfirmed/60 pl-4 text-[0.92rem] leading-relaxed text-charcoal">{h.leadershipNote}</p>}
            {current.length ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {current.map((p, i) => (
                  <div key={i} className="border-t border-ink pt-4">
                    <Link href={`/designers/${p.designerSlug}`} className="font-serif text-3xl text-ink hover:text-bronze">
                      {p.designerName}
                    </Link>
                    <p className="mt-1 text-sm">{p.role}</p>
                    <dl className="mt-3 space-y-1 text-[0.8rem] text-greige">
                      {p.announced && <div>Announced: {fmtDate(p.announced)}</div>}
                      <div>{p.status === "announced" ? "Starts" : "In role since"}: {fmtDate(p.start)}</div>
                      {p.firstCollection && <div>First collection: {p.firstCollection}</div>}
                      <div>Scope: {SCOPE_LABEL[p.scope]}</div>
                      <div>Verified on {fmtDate(p.verifiedOn)}</div>
                    </dl>
                  </div>
                ))}
              </div>
            ) : (
              !h.leadershipNote && <p className="text-greige">No current creative director on record.</p>
            )}
          </section>

          <section>
            <p className="label mb-5">History</p>
            <div className="prose-research max-w-3xl">
              {h.background.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <p className="mt-4 text-sm text-greige">Founders: {h.founders.join(", ") || "—"} · Parent company: {h.parentCompany ?? "Independent / not recorded"}</p>
          </section>

          <section>
            <div className="mb-5 flex items-baseline justify-between">
              <p className="label">Creative directors on record</p>
              <Link href={`/timelines?houses=${slug}`} className="text-[0.7rem] uppercase tracking-[0.16em] text-ink link-underline">
                Timeline view
              </Link>
            </div>
            <ol className="divide-y divide-stone/70 border-y border-stone/70">
              {positions.map((p, i) => (
                <li key={i} className="grid gap-2 py-4 sm:grid-cols-12 sm:items-baseline">
                  <span className="text-[0.8rem] text-greige sm:col-span-3">
                    {fmtDate(p.start)} – {p.end ? fmtDate(p.end) : p.status === "announced" ? "announced" : "present"}
                  </span>
                  <span className="sm:col-span-6">
                    <Link href={curated.has(p.designerSlug) ? `/designers/${p.designerSlug}` : `/designers/${p.designerSlug}`} className="font-serif text-xl text-ink hover:text-bronze">
                      {p.designerName}
                    </Link>
                    <span className="ml-2 text-[0.82rem] text-greige">{p.role}</span>
                    {p.note && <span className="mt-1 block text-[0.78rem] text-greige">{p.note}</span>}
                  </span>
                  <span className="sm:col-span-3 sm:text-right">
                    <StatusBadge status={p.verification} />
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {collections.length > 0 && (
            <section>
              <p className="label mb-6">Collections in the archive</p>
              <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3">
                {collections.map((c) => (
                  <CollectionCard key={c.slug} c={c} cat={cat} />
                ))}
              </div>
            </section>
          )}

          <section>
            <p className="label mb-5">Sources</p>
            <SourceList sources={sources} />
          </section>
        </div>

        <aside className="space-y-10 lg:col-span-4">
          {list("Signature products", h.signatureProducts)}
          {list("Brand codes", h.brandCodes)}
          {list("Craftsmanship", h.craftsmanship)}
          {list("Materials", h.materials)}
          {list("Notable collaborations", h.notableCollaborations)}
          {concepts.length > 0 && (
            <div>
              <p className="label mb-3">Design language</p>
              <div className="flex flex-wrap gap-2">
                {concepts.map((c) => (
                  <Link key={c.slug} href={`/design-language/${c.slug}`} className="chip">
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </Container>
    </>
  );
}
