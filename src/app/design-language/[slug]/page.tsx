import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionCard, HouseCard } from "@/components/cards";
import { Container, StatusBadge } from "@/components/ui";
import { WorkspaceActions } from "@/components/WorkspaceActions";
import { getUser } from "@/lib/auth";
import { hasSupabase } from "@/lib/env";
import { bookmarkFor } from "@/lib/workspace";
import { designersForConcept, getCatalogue } from "@/lib/data/catalogue";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/design-language/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: (await getCatalogue()).concepts.find((c) => c.slug === slug)?.name ?? "Design language" };
}

export default async function ConceptPage({ params }: PageProps<"/design-language/[slug]">) {
  const { slug } = await params;
  const cat = await getCatalogue();
  const c = cat.concepts.find((x) => x.slug === slug);
  if (!c) notFound();
  const user = await getUser();
  const bookmark = user ? await bookmarkFor("concept", slug) : null;
  const designers = designersForConcept(cat, slug);
  const houses = c.houses.map((h) => cat.houses.find((x) => x.slug === h)).filter((h) => h !== undefined);
  const collections = c.collections.map((s) => cat.collections.find((x) => x.slug === s)).filter((x) => x !== undefined);
  const list = (label: string, xs: string[]) => (
    <div>
      <p className="label mb-3">{label}</p>
      {xs.length ? (
        <ul className="space-y-1.5 text-[0.92rem]">
          {xs.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm italic text-greige">Reliable information not found.</p>
      )}
    </div>
  );
  return (
    <>
      <section className="bg-ivory">
        <Container className="py-16 md:py-24">
          <Link href="/design-language" className="label hover:text-ink">
            ← Design language
          </Link>
          <h1 className="display rise mt-6 text-7xl md:text-9xl">{c.name}</h1>
          <p className="mt-8 max-w-3xl font-serif text-2xl leading-snug text-charcoal md:text-3xl">{c.definition}</p>
          <div className="mt-8">
            <WorkspaceActions signedIn={Boolean(user)} enabled={hasSupabase()} targetType="concept" targetId={slug} label={c.name} initial={bookmark} returnTo={`/design-language/${slug}`} />
          </div>
        </Container>
      </section>
      <Container className="grid gap-16 pt-16 lg:grid-cols-12">
        <div className="space-y-14 lg:col-span-8">
          <section>
            <div className="mb-4 flex items-center gap-3">
              <p className="label">Historical background</p>
              <StatusBadge status="analytical_interpretation" />
            </div>
            <p className="prose-research max-w-3xl">{c.history}</p>
          </section>
          <section>
            <p className="label mb-6">Designers associated with {c.name.toLowerCase()}</p>
            <ul className="divide-y divide-stone/70 border-y border-stone/70">
              {designers.map(({ designer, link }) => (
                <li key={designer.slug} className="grid gap-2 py-5 md:grid-cols-12">
                  <Link href={`/designers/${designer.slug}`} className="font-serif text-2xl text-ink hover:text-bronze md:col-span-4">
                    {designer.name}
                  </Link>
                  <p className="text-[0.88rem] leading-relaxed text-greige md:col-span-8">{link.reason}</p>
                </li>
              ))}
            </ul>
          </section>
          {houses.length > 0 && (
            <section>
              <p className="label mb-6">Fashion houses</p>
              <div className="grid gap-8 sm:grid-cols-2">
                {houses.map((h) => (
                  <HouseCard key={h.slug} h={h} cat={cat} />
                ))}
              </div>
            </section>
          )}
          {collections.length > 0 && (
            <section>
              <p className="label mb-6">Collections</p>
              <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
                {collections.map((x) => (
                  <CollectionCard key={x.slug} c={x} cat={cat} />
                ))}
              </div>
            </section>
          )}
        </div>
        <aside className="space-y-10 lg:col-span-4">
          {list("Key characteristics", c.characteristics)}
          {list("Materials", c.materials)}
          {list("Silhouettes", c.silhouettes)}
          {list("Construction techniques", c.construction)}
          <div>
            <p className="label mb-3">Further reading</p>
            {c.furtherReading.length ? (
              <ul className="space-y-2 text-[0.88rem]">
                {c.furtherReading.map((r) => (
                  <li key={r.url}>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="link-underline">
                      {r.title}
                    </a>
                    <span className="block text-[0.72rem] text-greige">{r.publisher}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm italic text-greige">Reliable information not found.</p>
            )}
          </div>
        </aside>
      </Container>
    </>
  );
}
