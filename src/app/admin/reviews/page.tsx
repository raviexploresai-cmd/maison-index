import Link from "next/link";
import { listProfiles } from "@/lib/data/store";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Reviews({ searchParams }: PageProps<"/admin/reviews">) {
  const sp = await searchParams;
  const state = typeof sp.state === "string" ? sp.state : "pending";
  const profiles = await listProfiles(state, 300);
  return (
    <div>
      <h1 className="display text-5xl">Review queue</h1>
      <div className="my-8 flex gap-2">
        {["pending", "approved", "rejected", "archived"].map((s) => (
          <Link key={s} href={`/admin/reviews?state=${s}`} className={`chip ${state === s ? "chip-active" : ""}`}>{s}</Link>
        ))}
      </div>
      <ul className="divide-y divide-stone/70 border-y border-stone/70">
        {profiles.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/reviews/${p.id}`} className="grid gap-2 py-4 hover:bg-ivory md:grid-cols-12">
              <span className="font-serif text-2xl md:col-span-4">{p.subjectName}</span>
              <span className="text-sm text-greige md:col-span-3">{p.mode} · {fmtDate(p.researchedAt.slice(0, 10))}</span>
              <span className="text-sm text-greige md:col-span-3">{p.sources.length} sources · {p.citationReport.removed} citations removed</span>
              <span className="text-sm md:col-span-2 md:text-right">{p.contradictions.length} contradictions</span>
            </Link>
          </li>
        ))}
        {!profiles.length && <li className="py-6 text-greige">Nothing in this state.</li>}
      </ul>
    </div>
  );
}
