import Link from "next/link";
import { getCatalogue } from "@/lib/data/catalogue";
import { listProfiles, monthSpend } from "@/lib/data/store";
import { configIssues } from "@/lib/env";
import { supabaseService } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const db = supabaseService()!;
  const cat = await getCatalogue();
  const [pending, spend, errors, jobs] = await Promise.all([
    listProfiles("pending", 500),
    monthSpend(),
    db.from("error_log").select("*").order("created_at", { ascending: false }).limit(8),
    db.from("research_jobs").select("id, query, mode, stage, created_at, error").order("created_at", { ascending: false }).limit(10),
  ]);
  const issues = configIssues();
  const stat = (n: string | number, l: string) => (
    <div className="border-t border-ink pt-4">
      <p className="font-serif text-5xl">{n}</p>
      <p className="label mt-2">{l}</p>
    </div>
  );
  return (
    <div className="space-y-16">
      <h1 className="display text-5xl">Overview</h1>
      {cat.backend === "seed" && (
        <p className="border border-bronze/50 bg-bronze/5 p-4 text-sm">The database has no designers yet, so the site is serving the bundled dataset. Run <code>npm run db:seed</code> (see docs/SETUP.md) to load it into Supabase so edits here take effect.</p>
      )}
      {issues.length > 0 && (
        <ul className="space-y-2 text-sm">
          {issues.map((i) => (
            <li key={i.key} className="border-l-2 border-unconfirmed pl-3"><strong>{i.key}</strong>: {i.message} <span className="text-greige">{i.where}</span></li>
          ))}
        </ul>
      )}
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
        {stat(cat.designers.length, "Designers")}
        {stat(cat.houses.length, "Houses")}
        {stat(cat.collections.length, "Collections")}
        {stat(pending.length, "Awaiting review")}
        {stat(`$${spend.toFixed(2)}`, "Est. AI spend this month")}
      </div>
      <div className="grid gap-12 lg:grid-cols-2">
        <section>
          <p className="label mb-4">Recent research jobs</p>
          <ul className="divide-y divide-stone/70 border-y border-stone/70 text-sm">
            {(jobs.data ?? []).map((j) => (
              <li key={j.id} className="flex justify-between gap-3 py-2.5">
                <span>{j.query} <span className="text-greige">· {j.mode}</span></span>
                <span className={j.stage === "failed" ? "text-unconfirmed" : "text-greige"}>{j.stage}</span>
              </li>
            ))}
            {!jobs.data?.length && <li className="py-3 text-greige">No jobs yet.</li>}
          </ul>
        </section>
        <section>
          <p className="label mb-4">Recent errors</p>
          <ul className="divide-y divide-stone/70 border-y border-stone/70 text-sm">
            {(errors.data ?? []).map((e) => (
              <li key={e.id} className="py-2.5"><span className="text-greige">{String(e.created_at).slice(0, 16)} · {e.scope}</span><br />{e.message}</li>
            ))}
            {!errors.data?.length && <li className="py-3 text-greige">No errors logged.</li>}
          </ul>
        </section>
      </div>
      <Link href="/admin/reviews" className="btn-primary">Open review queue</Link>
    </div>
  );
}
