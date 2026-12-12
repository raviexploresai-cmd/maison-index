"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export interface TLPosition {
  designerSlug: string;
  designerName: string;
  houseSlug: string;
  role: string;
  scope: string;
  announced: string | null;
  start: string | null;
  end: string | null;
  firstCollection: string | null;
  status: string;
  verification: string;
  note: string | null;
  sources: { title: string; url: string }[];
  curated: boolean;
}

const yr = (d: string | null) => (d ? Number(d.slice(0, 4)) : null);
const NOW = new Date().getFullYear() + 1;
const COLORS: Record<string, string> = { current: "bg-bronze", founder: "bg-charcoal", former: "bg-ink/80", announced: "bg-bronze/40 border border-dashed border-bronze" };

export function TimelineExplorer({ houses, designers, positions, initialHouses, initialMode }: { houses: { slug: string; name: string }[]; designers: { slug: string; name: string }[]; positions: TLPosition[]; initialHouses: string[]; initialMode: "houses" | "designers" }) {
  const router = useRouter();
  const [mode, setMode] = useState<"houses" | "designers">(initialMode);
  const [selected, setSelected] = useState<string[]>(initialHouses);
  const [from, setFrom] = useState<number | "">("");
  const [to, setTo] = useState<number | "">("");
  const [active, setActive] = useState<TLPosition | null>(null);
  const [filter, setFilter] = useState("");

  const options = mode === "houses" ? houses : designers;
  const rows = useMemo(
    () =>
      selected.map((slug) => ({
        slug,
        name: options.find((o) => o.slug === slug)?.name ?? slug,
        items: positions.filter((p) => (mode === "houses" ? p.houseSlug === slug : p.designerSlug === slug) && yr(p.start ?? p.announced)),
      })),
    [selected, positions, mode, options],
  );
  const all = rows.flatMap((r) => r.items);
  const dataMin = all.length ? Math.min(...all.map((p) => yr(p.start ?? p.announced)!)) : 1950;
  const min = typeof from === "number" ? from : Math.floor(dataMin / 10) * 10;
  const max = typeof to === "number" ? to : NOW;
  const span = Math.max(1, max - min);
  const pct = (y: number) => ((Math.min(Math.max(y, min), max) - min) / span) * 100;
  const ticks = Array.from({ length: Math.floor(span / 10) + 1 }, (_, i) => Math.ceil(min / 10) * 10 + i * 10).filter((t) => t <= max);

  const toggle = (slug: string) => {
    const next = selected.includes(slug) ? selected.filter((s) => s !== slug) : [...selected, slug];
    setSelected(next);
    router.replace(`/timelines?${mode}=${next.join(",")}`, { scroll: false });
  };
  const switchMode = (m: "houses" | "designers") => {
    setMode(m);
    setSelected([]);
    setActive(null);
    router.replace(`/timelines?mode=${m}`, { scroll: false });
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-3">
        <span className="label mr-2">View by</span>
        {(["houses", "designers"] as const).map((m) => (
          <button key={m} onClick={() => switchMode(m)} className={`chip ${mode === m ? "chip-active" : ""}`}>
            {m === "houses" ? "Fashion house" : "Designer career"}
          </button>
        ))}
        <span className="label ml-6 mr-2">Period</span>
        <input type="number" placeholder="From" value={from} onChange={(e) => setFrom(e.target.value ? Number(e.target.value) : "")} className="w-24 border-b border-stone bg-transparent py-1 text-sm focus:border-ink focus:outline-none" aria-label="From year" />
        <input type="number" placeholder="To" value={to} onChange={(e) => setTo(e.target.value ? Number(e.target.value) : "")} className="w-24 border-b border-stone bg-transparent py-1 text-sm focus:border-ink focus:outline-none" aria-label="To year" />
      </div>

      <div>
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={mode === "houses" ? "Filter houses…" : "Filter designers…"} className="field max-w-sm" />
        <div className="no-scrollbar mt-4 flex max-h-36 flex-wrap gap-2 overflow-y-auto">
          {options
            .filter((o) => !filter || o.name.toLowerCase().includes(filter.toLowerCase()))
            .map((o) => (
              <button key={o.slug} onClick={() => toggle(o.slug)} className={`chip ${selected.includes(o.slug) ? "chip-active" : ""}`}>
                {o.name}
              </button>
            ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="border border-dashed border-stone px-6 py-10 text-center text-sm text-greige">Choose one or more {mode === "houses" ? "houses" : "designers"} to compare their creative leadership over time.</p>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="relative ml-44 h-6 border-b border-stone">
              {ticks.map((t) => (
                <span key={t} className="absolute -translate-x-1/2 text-[0.65rem] text-taupe" style={{ left: `${pct(t)}%` }}>
                  {t}
                </span>
              ))}
            </div>
            {rows.map((r) => (
              <div key={r.slug} className="grid grid-cols-[11rem_1fr] items-start gap-0 border-b border-stone/50 py-3">
                <Link href={mode === "houses" ? `/houses/${r.slug}` : `/designers/${r.slug}`} className="pr-4 font-serif text-lg leading-tight text-ink hover:text-bronze">
                  {r.name}
                </Link>
                <div className="relative" style={{ height: `${Math.max(1, r.items.length) * 26}px` }}>
                  {ticks.map((t) => (
                    <span key={t} className="absolute top-0 h-full w-px bg-stone/40" style={{ left: `${pct(t)}%` }} />
                  ))}
                  {r.items.map((p, i) => {
                    const s = yr(p.start ?? p.announced)!;
                    const e = yr(p.end) ?? (p.status === "current" || p.status === "announced" ? NOW : s + 1);
                    if (e < min || s > max) return null;
                    const fc = p.firstCollection?.match(/(\d{4})/)?.[1];
                    return (
                      <button
                        key={i}
                        onClick={() => setActive(p)}
                        className={`group absolute flex h-5 items-center overflow-hidden px-1.5 text-left text-[0.62rem] text-ivory transition hover:opacity-80 ${COLORS[p.status] ?? COLORS.former} ${active === p ? "ring-2 ring-ink ring-offset-1" : ""}`}
                        style={{ top: i * 26, left: `${pct(s)}%`, width: `max(${Math.max(0.6, pct(e) - pct(s))}%, 6px)` }}
                        title={`${p.designerName} · ${p.role} · ${p.start ?? "?"}–${p.end ?? "present"}`}
                      >
                        <span className={`truncate ${p.status === "announced" ? "text-ink" : ""}`}>{mode === "houses" ? p.designerName : houses.find((h) => h.slug === p.houseSlug)?.name}</span>
                        {fc && Number(fc) >= min && Number(fc) <= max && <span className="absolute top-0 h-full w-0.5 bg-ivory/80" style={{ left: `${((Number(fc) - s) / Math.max(1, e - s)) * 100}%` }} aria-hidden />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-5 text-[0.7rem] text-greige">
        <span className="flex items-center gap-2"><span className="h-3 w-6 bg-charcoal" /> Founder</span>
        <span className="flex items-center gap-2"><span className="h-3 w-6 bg-ink/80" /> Former</span>
        <span className="flex items-center gap-2"><span className="h-3 w-6 bg-bronze" /> Current</span>
        <span className="flex items-center gap-2"><span className="h-3 w-6 border border-dashed border-bronze bg-bronze/40" /> Announced</span>
        <span className="flex items-center gap-2"><span className="h-3 w-0.5 bg-ink" /> First collection (where dated)</span>
      </div>

      {active && (
        <div className="border border-ink p-6" aria-live="polite">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="label">{houses.find((h) => h.slug === active.houseSlug)?.name}</p>
              <h3 className="mt-2 font-serif text-3xl">
                {active.curated ? <Link href={`/designers/${active.designerSlug}`} className="hover:text-bronze">{active.designerName}</Link> : active.designerName}
              </h3>
              <p className="mt-1 text-sm">{active.role}</p>
            </div>
            <button onClick={() => setActive(null)} className="btn-quiet">Close</button>
          </div>
          <dl className="mt-5 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            <div><dt className="label inline">Appointment announced </dt><dd className="inline">{active.announced ?? "not recorded"}</dd></div>
            <div><dt className="label inline">Start </dt><dd className="inline">{active.start ?? "not recorded"}</dd></div>
            <div><dt className="label inline">Departure </dt><dd className="inline">{active.end ?? (active.status === "current" ? "in role" : "not recorded")}</dd></div>
            <div><dt className="label inline">First collection </dt><dd className="inline">{active.firstCollection ?? "not recorded"}</dd></div>
            <div><dt className="label inline">Scope </dt><dd className="inline">{active.scope.replace("_", " ")}</dd></div>
            <div><dt className="label inline">Verification </dt><dd className="inline">{active.verification.replace(/_/g, " ")}</dd></div>
          </dl>
          {active.note && <p className="mt-4 text-sm text-greige">{active.note}</p>}
          {active.sources.length > 0 && (
            <ul className="mt-4 space-y-1 text-[0.8rem]">
              {active.sources.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="link-underline">{s.title}</a></li>
              ))}
            </ul>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/runway?house=${active.houseSlug}${active.curated ? `&designer=${active.designerSlug}` : ""}`} className="btn-ghost py-2">Collections from this period</Link>
            {active.curated && <Link href={`/designers/${active.designerSlug}`} className="btn-ghost py-2">Open profile</Link>}
          </div>
          {!active.curated && (
            <Link href={`/research?q=${encodeURIComponent(active.designerName)}`} className="btn-ghost mt-5 py-2">Research {active.designerName}</Link>
          )}
        </div>
      )}
    </div>
  );
}
