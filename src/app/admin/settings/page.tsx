import { daysAgoISO } from "@/lib/format";
import { LimitsForm } from "@/components/admin/LimitsForm";
import { getLimits } from "@/lib/research/limits";
import { supabaseService } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const db = supabaseService()!;
  const limits = await getLimits();
  const since = daysAgoISO(30);
  const { data: usage } = await db.from("usage_events").select("kind, input_tokens, output_tokens, web_searches, est_cost_usd, created_at").gte("created_at", since).limit(20000);
  const byKind = new Map<string, { n: number; inT: number; outT: number; ws: number; cost: number }>();
  for (const u of usage ?? []) {
    const k = byKind.get(u.kind) ?? { n: 0, inT: 0, outT: 0, ws: 0, cost: 0 };
    k.n++; k.inT += u.input_tokens; k.outT += u.output_tokens; k.ws += u.web_searches; k.cost += Number(u.est_cost_usd);
    byKind.set(u.kind, k);
  }
  return (
    <div className="space-y-16">
      <section>
        <h1 className="display mb-8 text-5xl">Limits</h1>
        <LimitsForm initial={limits} />
      </section>
      <section>
        <p className="label mb-4">Usage, last 30 days (estimated cost)</p>
        <table className="w-full max-w-3xl text-left text-sm">
          <thead><tr className="border-b border-ink"><th className="py-2">Kind</th><th>Calls</th><th>Input tokens</th><th>Output tokens</th><th>Web searches</th><th>Est. USD</th></tr></thead>
          <tbody>
            {[...byKind.entries()].map(([k, v]) => (
              <tr key={k} className="border-b border-stone/70"><td className="py-2">{k}</td><td>{v.n}</td><td>{v.inT.toLocaleString()}</td><td>{v.outT.toLocaleString()}</td><td>{v.ws}</td><td>${v.cost.toFixed(2)}</td></tr>
            ))}
            {!byKind.size && <tr><td className="py-3 text-greige" colSpan={6}>No AI usage recorded yet.</td></tr>}
          </tbody>
        </table>
        <p className="mt-3 text-[0.75rem] text-greige">On the free setup (Gemini free tier + Tavily free plan) the cost is $0; the counters show usage against free quotas (Tavily: 1,000 credits a month, counted as web searches). With the optional Claude upgrade, estimates use list prices (Claude Opus 5.5 $4 / $20 per million tokens; web search $10 per 1,000). Check the provider console for billed amounts.</p>
      </section>
    </div>
  );
}
