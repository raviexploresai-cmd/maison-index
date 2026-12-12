import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, SourceList, StatusBadge } from "@/components/ui";
import { WorkspaceActions } from "@/components/WorkspaceActions";
import { getUser } from "@/lib/auth";
import { getCatalogue, sourcesFor } from "@/lib/data/catalogue";
import { hasSupabase } from "@/lib/env";
import { bookmarkFor } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/runway/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: (await getCatalogue()).collections.find((c) => c.slug === slug)?.title ?? "Collection" };
}

export default async function CollectionPage({ params }: PageProps<"/runway/[slug]">) {
  const { slug } = await params;
  const cat = await getCatalogue();
  const c = cat.collections.find((x) => x.slug === slug);
  if (!c) notFound();
  const house = cat.houses.find((h) => h.slug === c.houseSlug);
  const user = await getUser();
  const bookmark = user ? await bookmarkFor("collection", slug) : null;
  const sources = sourcesFor(cat, c.sourceIds);
  const images = c.images.filter((i) => i.displayAllowed);
  const concepts = cat.concepts.filter((k) => k.collections.includes(slug));
  const names = c.designerSlugs.map((s) => ({ slug: s, name: cat.designers.find((d) => d.slug === s)?.name ?? cat.positions.find((p) => p.designerSlug === s)?.designerName ?? s }));
  const block = (label: string, xs: string[]) =>
    xs.length ? (
      <div>
        <p className="label mb-3">{label}</p>
        <ul className="space-y-1.5 text-[0.92rem]">
          {xs.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
    ) : (
      <div>
        <p className="label mb-3">{label}</p>
        <p className="text-sm italic text-greige">Reliable information not found.</p>
      </div>
    );

  return (
    <>
      <section className="pleats-dark grain relative text-ivory">
        <Container className="relative z-10 py-16 md:py-24">
          <p className="label text-ivory/60">
            {c.season} {c.year} · {c.fashionWeek ?? "—"} · {c.gender === "co_ed" ? "Co-ed" : c.gender}
          </p>
          <h1 className="font-serif rise mt-5 max-w-4xl text-5xl font-light leading-[0.95] md:text-7xl">{c.title}</h1>
          <p className="mt-6 text-[0.95rem] text-ivory/75">
            {names.map((n, i) => (
              <span key={n.slug}>
                {i > 0 && " & "}
                <Link href={`/designers/${n.slug}`} className="underline decoration-ivory/30 underline-offset-4 hover:decoration-ivory">
                  {n.name}
                </Link>
              </span>
            ))}{" "}
            for{" "}
            <Link href={`/houses/${c.houseSlug}`} className="underline decoration-ivory/30 underline-offset-4 hover:decoration-ivory">
              {house?.name}
            </Link>
          </p>
        </Container>
      </section>
      <Container className="grid gap-16 pt-14 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-4">
            <StatusBadge status={c.verification} />
            <WorkspaceActions signedIn={Boolean(user)} enabled={hasSupabase()} targetType="collection" targetId={slug} label={c.title} initial={bookmark} returnTo={`/runway/${slug}`} />
          </div>
          <section>
            <p className="label mb-4">Description</p>
            <p className="prose-research max-w-3xl">{c.description}</p>
          </section>
          {c.inspiration && (
            <section>
              <p className="label mb-4">Inspiration</p>
              <p className="prose-research max-w-3xl">{c.inspiration}</p>
            </section>
          )}
          {c.analysis && (
            <section>
              <div className="mb-4 flex items-center gap-3">
                <p className="label">Analysis</p>
                <StatusBadge status="analytical_interpretation" />
              </div>
              <p className="prose-research max-w-3xl">{c.analysis.replace(/^Analytical interpretation:\s*/i, "")}</p>
            </section>
          )}
          <section>
            <p className="label mb-4">Image gallery</p>
            {images.length ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {images.map((i) => (
                  <figure key={i.url}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.url} alt={`${c.title} look`} className="aspect-[2/3] w-full object-cover" />
                    <figcaption className="mt-1 text-[0.65rem] text-greige">
                      {[i.photographer, i.copyright, i.licence].filter(Boolean).join(" · ")} ·{" "}
                      <a className="link-underline" href={i.sourceUrl} target="_blank" rel="noopener noreferrer">
                        {i.source}
                      </a>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`${i === 1 ? "pleats-dark" : "pleats"} grain relative aspect-[2/3]`} aria-hidden />
                ))}
                <p className="col-span-3 text-[0.8rem] text-greige">
                  No licensed runway images have been added for this collection. View the looks in the original coverage listed under Sources.
                </p>
              </div>
            )}
          </section>
          <section>
            <p className="label mb-4">Sources</p>
            <SourceList sources={sources} />
          </section>
        </div>
        <aside className="space-y-10 lg:col-span-4">
          {block("Key looks", c.keyLooks)}
          {block("Materials", c.materials)}
          {block("Silhouettes", c.silhouettes)}
          {concepts.length > 0 && (
            <div>
              <p className="label mb-3">Design language</p>
              <div className="flex flex-wrap gap-2">
                {concepts.map((k) => (
                  <Link key={k.slug} href={`/design-language/${k.slug}`} className="chip">
                    {k.name}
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
