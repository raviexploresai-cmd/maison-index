import type { Metadata } from "next";
import Link from "next/link";
import { CompareAnalysis, ComparePicker } from "@/components/CompareTool";
import { Container, PageHeader } from "@/components/ui";
import { getCatalogue, positionsFor } from "@/lib/data/catalogue";
import { hasClaude } from "@/lib/env";
import { CATEGORY_LABEL, fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Compare designers" };
export const dynamic = "force-dynamic";

export default async function Compare({ searchParams }: PageProps<"/compare">) {
  const sp = await searchParams;
  const cat = await getCatalogue();
  const selected = (typeof sp.d === "string" ? sp.d.split(",") : []).filter((s) => cat.designers.some((d) => d.slug === s)).slice(0, 4);
  const ds = selected.map((s) => cat.designers.find((d) => d.slug === s)!);
  const all = [...cat.designers].sort((a, b) => a.name.localeCompare(b.name)).map((d) => ({ slug: d.slug, name: d.name }));
  const conceptCount = new Map<string, number>();
  ds.forEach((d) => d.concepts.forEach((c) => conceptCount.set(c.concept, (conceptCount.get(c.concept) ?? 0) + 1)));
  const name = (slug: string) => cat.concepts.find((c) => c.slug === slug)?.name ?? slug;
  const rows: { label: string; render: (d: (typeof ds)[number]) => React.ReactNode }[] = [
    { label: "Nationality", render: (d) => d.nationality || "—" },
    { label: "Born", render: (d) => (d.born ? fmtDate(d.born) : "—") },
    { label: "Active", render: (d) => d.period },
    { label: "Education", render: (d) => d.education.join("; ") || "—" },
    { label: "Fashion capitals", render: (d) => d.capitals.join(", ") || "—" },
    { label: "Categories", render: (d) => d.categories.map((c) => CATEGORY_LABEL[c]).join(", ") },
    {
      label: "Positions",
      render: (d) => (
        <ul className="space-y-1">
          {positionsFor(cat, { designer: d.slug }).map((p, i) => (
            <li key={i}>
              {cat.houses.find((h) => h.slug === p.houseSlug)?.name} <span className="text-greige">({p.start?.slice(0, 4) ?? "?"}–{p.end?.slice(0, 4) ?? (p.status === "current" ? "now" : "?")})</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      label: "Design language",
      render: (d) => (
        <div className="flex flex-wrap gap-1.5">
          {d.concepts.map((c) => (
            <Link key={c.concept} href={`/design-language/${c.concept}`} className={`chip ${conceptCount.get(c.concept)! > 1 ? "chip-active" : ""}`} title={c.reason}>
              {name(c.concept)}
            </Link>
          ))}
        </div>
      ),
    },
    { label: "Collections in archive", render: (d) => cat.collections.filter((c) => c.designerSlugs.includes(d.slug)).map((c) => c.title).join("; ") || "—" },
  ];
  return (
    <>
      <PageHeader kicker="Comparison tool" title={<>Designers, <em>side by side</em></>}>
        Choose two to four designers. Shared design concepts are highlighted. The optional AI analysis compares silhouettes, materials, philosophy and approach to house codes, with every fact cited and interpretation labelled.
      </PageHeader>
      <Container className="space-y-14">
        <ComparePicker all={all} selected={selected} />
        {ds.length >= 2 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-[0.88rem]">
                <thead>
                  <tr className="border-b border-ink">
                    <th className="w-44 py-4" />
                    {ds.map((d) => (
                      <th key={d.slug} className="py-4 pr-6 align-bottom">
                        <Link href={`/designers/${d.slug}`} className="font-serif text-3xl font-normal text-ink hover:text-bronze">
                          {d.name}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-b border-stone/70 align-top">
                      <th className="label py-4 pr-4 font-medium">{r.label}</th>
                      {ds.map((d) => (
                        <td key={d.slug} className="py-4 pr-6">
                          {r.render(d)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <section className="border-t border-ink pt-8">
              <p className="label mb-6">Comparative analysis</p>
              <CompareAnalysis designers={selected} enabled={hasClaude()} />
            </section>
          </>
        ) : (
          <p className="border border-dashed border-stone px-6 py-10 text-center text-sm text-greige">Add at least two designers to compare. Try Rei Kawakubo and Martin Margiela.</p>
        )}
      </Container>
    </>
  );
}
