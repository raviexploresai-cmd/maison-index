import Link from "next/link";
import { SECTIONS } from "@/lib/research/schema";
import type { Contradiction, ResearchSection, Source } from "@/lib/types";
import { Cite, SourceList, StatusBadge } from "./ui";

const NOT_FOUND = "Reliable information not found.";

/** Splits "value [S1, S3]" into the value and its citation ids. */
function splitCites(v: string): { text: string; ids: string[] } {
  const m = v.match(/^(.*?)\s*\[([^\]]+)\]\s*$/);
  if (!m) return { text: v, ids: [] };
  return { text: m[1], ids: m[2].split(",").map((s) => s.trim()) };
}

export function ProfileView({
  sections,
  sources,
  contradictions = [],
  gaps = [],
  report,
}: {
  sections: ResearchSection[];
  sources: Source[];
  contradictions?: Contradiction[];
  gaps?: string[];
  report?: { total: number; valid: number; removed: number; notes: string[] };
}) {
  const ordered = SECTIONS.map((def) => sections.find((s) => s.key === def.key) ?? { key: def.key, title: def.title, summary: NOT_FOUND, claims: [] });
  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <nav aria-label="Profile sections" className="hidden lg:col-span-3 lg:block">
        <ol className="sticky top-36 space-y-2 text-[0.72rem] uppercase tracking-[0.14em]">
          {SECTIONS.map((s) => (
            <li key={s.key}>
              <a href={`#section-${s.key}`} className="flex gap-3 text-greige hover:text-ink">
                <span className="text-taupe">{s.n}</span>
                {s.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="space-y-16 lg:col-span-9">
        {ordered.map((s, idx) => {
          const n = SECTIONS[idx].n;
          const fields = Object.entries(s.fields ?? {});
          const empty = !s.summary?.trim() && !s.claims.length && !fields.length && !(s.items ?? []).length;
          return (
            <section key={s.key} id={`section-${s.key}`} className="scroll-mt-32 border-t border-stone/70 pt-6">
              <div className="flex items-baseline gap-5">
                <span className="font-serif text-4xl font-light text-taupe">{n}</span>
                <h2 className="display text-3xl md:text-4xl">{s.title}</h2>
              </div>

              {s.key === "references" ? (
                <div className="mt-6 space-y-6">
                  {s.summary && <p className="text-sm text-greige">{s.summary}</p>}
                  <SourceList sources={sources} />
                  {report && (
                    <div className="border border-stone/70 bg-ivory p-5 text-[0.82rem] text-charcoal">
                      <p className="label mb-2">Citation check</p>
                      <p>
                        {report.valid} of {report.total} citations matched sources retrieved during research.
                        {report.removed > 0 && ` ${report.removed} unsupported citation(s) were removed and the affected claims downgraded.`}
                      </p>
                      {report.notes.map((x) => (
                        <p key={x} className="mt-1 text-greige">
                          {x}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-6 space-y-6">
                  {empty && <p className="text-[0.95rem] italic text-greige">{NOT_FOUND}</p>}
                  {s.summary?.trim() && (
                    <div className="prose-research max-w-3xl">
                      {s.summary.split(/\n{2,}/).map((p, i) => (
                        <p key={i} className={p === NOT_FOUND ? "italic text-greige" : ""}>
                          {p}
                        </p>
                      ))}
                    </div>
                  )}
                  {fields.length > 0 && (
                    <dl className="grid max-w-3xl gap-x-8 gap-y-3 border-y border-stone/60 py-5 sm:grid-cols-[12rem_1fr]">
                      {fields.map(([k, v]) => {
                        const { text, ids } = splitCites(v);
                        return (
                          <div key={k} className="contents">
                            <dt className="label pt-0.5">{k}</dt>
                            <dd className="text-[0.92rem] text-ink">
                              {text}
                              <Cite ids={ids} sources={sources} />
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  )}
                  {s.claims.length > 0 && (
                    <ul className="max-w-3xl space-y-3">
                      {s.claims.map((c, i) => (
                        <li key={i} className="grid gap-2 border-l-2 border-stone pl-4 sm:grid-cols-[1fr_auto] sm:gap-6">
                          <span className="text-[0.93rem] leading-relaxed">
                            {c.text}
                            <Cite ids={c.sourceIds} sources={sources} />
                          </span>
                          <StatusBadge status={c.status} className="self-start" />
                        </li>
                      ))}
                    </ul>
                  )}
                  {(s.items ?? []).length > 0 && (
                    <div className="divide-y divide-stone/60 border-y border-stone/60">
                      {s.items!.map((it, i) => {
                        const link = it.meta?.Link;
                        const meta = Object.entries(it.meta ?? {}).filter(([k]) => k !== "Link" && k !== "Concept");
                        return (
                          <article key={i} className="grid gap-3 py-5 md:grid-cols-12">
                            <div className="md:col-span-4">
                              <h3 className="font-serif text-xl leading-snug text-ink">
                                {link ? (
                                  <Link href={link} className="hover:text-bronze">
                                    {it.heading}
                                  </Link>
                                ) : it.meta?.Concept ? (
                                  <Link href={`/design-language/${it.meta.Concept}`} className="hover:text-bronze">
                                    {it.heading}
                                  </Link>
                                ) : (
                                  it.heading
                                )}
                              </h3>
                              {it.subheading && <p className="mt-1 text-[0.75rem] uppercase tracking-[0.12em] text-greige">{it.subheading}</p>}
                            </div>
                            <div className="md:col-span-6">
                              {it.body && (
                                <p className="text-[0.9rem] leading-relaxed text-charcoal">
                                  {it.body}
                                  <Cite ids={it.sourceIds} sources={sources} />
                                </p>
                              )}
                              {!it.body && <Cite ids={it.sourceIds} sources={sources} />}
                              {meta.length > 0 && (
                                <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.75rem] text-greige">
                                  {meta.map(([k, v]) => (
                                    <div key={k}>
                                      <dt className="inline text-taupe">{k}: </dt>
                                      <dd className="inline">{v}</dd>
                                    </div>
                                  ))}
                                </dl>
                              )}
                            </div>
                            <div className="md:col-span-2 md:text-right">
                              <StatusBadge status={it.status} />
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                  {(s.missing ?? []).length > 0 && (
                    <p className="text-[0.8rem] text-greige">
                      <span className="label mr-2">Not found</span>
                      {s.missing!.join("; ")}
                    </p>
                  )}
                </div>
              )}
            </section>
          );
        })}

        {(contradictions.length > 0 || gaps.length > 0) && (
          <section className="border-t border-ink pt-6">
            <p className="label">Research notes</p>
            {contradictions.length > 0 && (
              <div className="mt-6">
                <h3 className="font-serif text-2xl">Contradictions between sources</h3>
                <div className="mt-4 space-y-5">
                  {contradictions.map((c, i) => (
                    <div key={i} className="border-l-2 border-unconfirmed/60 pl-4">
                      <p className="font-medium text-ink">{c.topic}</p>
                      <ul className="mt-2 space-y-1 text-[0.88rem]">
                        {c.positions.map((p, j) => (
                          <li key={j}>
                            “{p.claim}”{p.date && <span className="text-greige"> ({p.date})</span>}
                            <Cite ids={p.sourceIds} sources={sources} />
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[0.85rem] text-greige">
                        <StatusBadge status="analytical_interpretation" className="mr-2" />
                        {c.assessment}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {gaps.length > 0 && (
              <div className="mt-8">
                <h3 className="font-serif text-2xl">Research gaps</h3>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-[0.88rem] text-greige">
                  {gaps.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
