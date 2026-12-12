import type { Metadata } from "next";
import Link from "next/link";
import { Container, PageHeader } from "@/components/ui";
import { designersForConcept, getCatalogue } from "@/lib/data/catalogue";

export const metadata: Metadata = { title: "Design language" };
export const dynamic = "force-dynamic";

export default async function DesignLanguage() {
  const cat = await getCatalogue();
  return (
    <>
      <PageHeader kicker="Design language research library" title={<>The grammar of <em>fashion</em></>}>
        Fifteen concepts that describe how designers think: definitions, histories, construction, materials and the designers and houses associated with each. Associations are editorial interpretations grounded in documented work.
      </PageHeader>
      <Container>
        <ol className="divide-y divide-stone/70 border-y border-stone/70">
          {cat.concepts.map((c, i) => {
            const n = designersForConcept(cat, c.slug).length;
            return (
              <li key={c.slug}>
                <Link href={`/design-language/${c.slug}`} className="group grid items-baseline gap-3 py-7 md:grid-cols-12">
                  <span className="font-serif text-2xl text-taupe md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display text-4xl group-hover:text-bronze md:col-span-4 md:text-5xl">{c.name}</span>
                  <span className="text-[0.9rem] leading-relaxed text-greige md:col-span-5">{c.definition}</span>
                  <span className="label md:col-span-2 md:text-right">{n} designers</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </Container>
    </>
  );
}
