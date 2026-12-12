"use client";

import { AlertTriangle, Check, Loader2, RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PublicJob } from "@/lib/research/public";

type Mode = "quick" | "detailed" | "academic";
interface ModeInfo { key: Mode; label: string; blurb: string; briefs: number }
interface ConfigIssue { key: string; message: string; where: string }
interface Existing { slug: string; name: string; origin: string; profileId: string | null; researchedAt: string | null }

const STEPS: { stage: string; label: string }[] = [
  { stage: "identifying", label: "Identify the correct individual" },
  { stage: "gathering", label: "Search and read official, press, museum and academic sources" },
  { stage: "synthesizing", label: "Cross-check facts, note contradictions, structure the ten sections" },
  { stage: "validating", label: "Validate every citation against retrieved sources" },
  { stage: "complete", label: "Save to the research library" },
];
const ORDER = ["queued", "identifying", "gathering", "synthesizing", "validating", "complete"];

export function ResearchConsole({
  modes,
  initialQuery,
  initialSlug,
  refresh,
  initialJobId,
  aiConfigured,
  signedIn,
}: {
  modes: ModeInfo[];
  initialQuery: string;
  initialSlug?: string;
  refresh: boolean;
  initialJobId?: string;
  aiConfigured: boolean;
  signedIn: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<Mode>("detailed");
  const [job, setJob] = useState<PublicJob | null>(null);
  const [existing, setExisting] = useState<Existing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<ConfigIssue | null>(null);
  const [busy, setBusy] = useState(false);
  const [refine, setRefine] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pollRef = useRef<(id: string) => void>(() => undefined);
  const poll = useCallback(async (id: string) => {
    try {
      const r = await fetch(`/api/research/jobs/${id}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Lost track of the research job.");
      setJob(j.job);
      const s = j.job.stage as string;
      if (["complete", "failed", "needs_disambiguation", "not_a_designer"].includes(s)) return;
      timer.current = setTimeout(() => pollRef.current(id), 2500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Network error while checking progress. Retrying…");
      timer.current = setTimeout(() => pollRef.current(id), 6000);
    }
  }, []);

  useEffect(() => {
    pollRef.current = poll;
  }, [poll]);

  useEffect(() => {
    if (initialJobId) timer.current = setTimeout(() => pollRef.current(initialJobId), 0);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [initialJobId]);

  const start = async (opts: { force?: boolean; chosenIdentity?: string } = {}) => {
    const q = query.trim();
    if (q.length < 2) {
      setError("Enter a designer, creative director or fashion house.");
      return;
    }
    setBusy(true);
    setError(null);
    setConfig(null);
    setExisting(null);
    setJob(null);
    if (timer.current) clearTimeout(timer.current);
    try {
      const r = await fetch("/api/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q, mode, designerSlug: initialSlug, force: opts.force ?? refresh, chosenIdentity: opts.chosenIdentity }),
      });
      const j = await r.json();
      if (j.config) setConfig(j.config);
      if (!r.ok) throw new Error(j.error ?? "Could not start research.");
      if (j.existing) {
        setExisting(j.existing);
        return;
      }
      setJob(j.job);
      window.history.replaceState(null, "", `/research?job=${j.job.id}`);
      poll(j.job.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start research.");
    } finally {
      setBusy(false);
    }
  };

  const act = async (body: object) => {
    if (!job) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/research/jobs/${job.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      if (j.job) setJob(j.job);
      poll(job.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  const running = job && !["complete", "failed", "needs_disambiguation", "not_a_designer"].includes(job.stage);
  const stageIdx = job ? ORDER.indexOf(job.stage) : -1;

  return (
    <div className="space-y-10">
      {!aiConfigured && (
        <div className="flex gap-3 border border-unconfirmed/40 bg-unconfirmed/5 p-5 text-sm text-charcoal">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-unconfirmed" />
          <div>
            <p className="font-medium text-ink">AI research is not configured on this deployment.</p>
            <p className="mt-1 text-greige">The site still works with the curated archive. An administrator needs to add a free Gemini key (GEMINI_API_KEY) and a free Tavily search key (TAVILY_API_KEY) to enable new research.</p>
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          start();
        }}
        className="space-y-8"
      >
        <label className="block">
          <span className="label">Designer, creative director or fashion house</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} disabled={Boolean(running)} placeholder="Search any fashion designer, creative director or fashion house..." className="field font-serif text-3xl md:text-4xl" maxLength={120} />
        </label>
        <fieldset>
          <legend className="label mb-4">Research depth</legend>
          <div className="grid gap-4 md:grid-cols-3">
            {modes.map((m) => {
              const locked = m.key === "academic" && !signedIn;
              return (
                <button
                  type="button"
                  key={m.key}
                  onClick={() => setMode(m.key)}
                  disabled={Boolean(running)}
                  aria-pressed={mode === m.key}
                  className={`border p-5 text-left transition ${mode === m.key ? "border-ink bg-ink text-ivory" : "border-stone hover:border-ink"}`}
                >
                  <span className="flex items-center justify-between">
                    <span className="font-serif text-2xl">{m.label}</span>
                    {mode === m.key && <Check className="h-4 w-4" />}
                  </span>
                  <span className={`mt-3 block text-[0.82rem] leading-relaxed ${mode === m.key ? "text-ivory/75" : "text-greige"}`}>{m.blurb}</span>
                  <span className={`mt-3 block text-[0.68rem] uppercase tracking-[0.16em] ${mode === m.key ? "text-ivory/60" : "text-taupe"}`}>
                    {m.briefs} research pass{m.briefs > 1 ? "es" : ""} · {m.key === "quick" ? "about 1–3 min" : m.key === "detailed" ? "about 3–6 min" : "about 6–15 min"}
                    {locked && " · sign-in required"}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy || Boolean(running) || !aiConfigured} className="btn-primary">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {refresh ? "Refresh research" : "Start research"}
          </button>
          <p className="text-[0.75rem] text-greige">Results are saved as an AI-researched draft with every source listed. Usage is limited per day.</p>
        </div>
      </form>

      {error && <p className="border-l-2 border-unconfirmed pl-4 text-sm text-unconfirmed" role="alert">{error}</p>}
      {config && (
        <div className="border border-stone bg-ivory p-5 text-sm">
          <p className="label">Configuration required · {config.key}</p>
          <p className="mt-2">{config.message}</p>
          <p className="mt-1 text-greige">{config.where}</p>
        </div>
      )}

      {existing && (
        <div className="border border-ink p-6">
          <p className="label">Saved profile found</p>
          <h3 className="mt-3 font-serif text-3xl">{existing.name}</h3>
          <p className="mt-2 text-sm text-greige">
            {existing.profileId ? `An AI study was saved on ${existing.researchedAt?.slice(0, 10)}.` : "This designer is in the curated archive."} Open the saved profile, or run new research to refresh it.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/designers/${existing.slug}`} className="btn-ghost py-2">
              Open saved profile
            </Link>
            <button onClick={() => start({ force: true })} className="btn-primary py-2" disabled={busy}>
              Refresh with new research
            </button>
          </div>
        </div>
      )}

      {job && (
        <section className="border border-stone/80 p-6 md:p-8" aria-live="polite">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="label">{job.mode} study</p>
              <h3 className="mt-2 font-serif text-3xl">{job.chosenIdentity ?? job.query}</h3>
            </div>
            <span className="font-serif text-4xl text-taupe">{job.progress}%</span>
          </div>
          <div className="mt-5 h-px w-full bg-stone">
            <div className="h-px bg-ink transition-all duration-700" style={{ width: `${job.progress}%` }} />
          </div>
          <p className="mt-4 text-sm text-charcoal">{job.message}</p>

          {(running || job.stage === "complete") && (
            <ol className="mt-6 space-y-2">
              {STEPS.map((s) => {
                const idx = ORDER.indexOf(s.stage);
                const done = stageIdx > idx || job.stage === "complete";
                const active = stageIdx === idx;
                return (
                  <li key={s.stage} className={`flex items-center gap-3 text-[0.85rem] ${done ? "text-ink" : active ? "text-ink" : "text-taupe"}`}>
                    {done ? <Check className="h-3.5 w-3.5 text-verified" /> : active ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <span className="h-3.5 w-3.5 rounded-full border border-stone" />}
                    {s.label}
                  </li>
                );
              })}
            </ol>
          )}

          {job.stage === "complete" && job.designerSlug && (
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => router.push(`/designers/${job.designerSlug}?profile=${job.profileId}`)} className="btn-primary">
                Open the profile
              </button>
              <Link href="/library" className="btn-ghost">
                Research library
              </Link>
            </div>
          )}

          {job.stage === "needs_disambiguation" && (
            <div className="mt-8 space-y-5">
              <p className="label">Choose the correct person</p>
              {job.candidates.length > 0 ? (
                <div className="grid gap-3 md:grid-cols-2">
                  {job.candidates.map((c, i) => (
                    <button key={i} onClick={() => act({ action: "choose", identity: `${c.name} (${c.disambiguator})` })} disabled={busy} className="border border-stone p-4 text-left hover:border-ink">
                      <span className="font-serif text-xl">{c.name}</span>
                      <span className="mt-1 block text-[0.8rem] text-greige">{c.description}</span>
                      <span className="mt-2 block text-[0.68rem] uppercase tracking-[0.14em] text-taupe">
                        {c.isFashionDesigner ? "Fashion" : "Not fashion"} · {c.confidence} confidence
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (refine.trim().length > 2) act({ action: "choose", identity: refine.trim() });
                }}
                className="flex flex-wrap items-end gap-3"
              >
                <label className="min-w-[16rem] flex-1">
                  <span className="label">Or add details (house, country, era)</span>
                  <input value={refine} onChange={(e) => setRefine(e.target.value)} className="field" placeholder={`${job.query}, creative director of …`} />
                </label>
                <button className="btn-ghost py-2" disabled={busy}>Research this</button>
              </form>
            </div>
          )}

          {job.stage === "not_a_designer" && (
            <div className="mt-8 space-y-4">
              <p className="text-sm text-charcoal">This search does not appear to be a fashion designer, so no designer profile was created.</p>
              {job.candidates.filter((c) => c.isFashionDesigner).length > 0 && (
                <div className="grid gap-3 md:grid-cols-2">
                  {job.candidates.filter((c) => c.isFashionDesigner).map((c, i) => (
                    <button key={i} onClick={() => act({ action: "choose", identity: `${c.name} (${c.disambiguator})` })} className="border border-stone p-4 text-left hover:border-ink">
                      <span className="font-serif text-xl">Did you mean {c.name}?</span>
                      <span className="mt-1 block text-[0.8rem] text-greige">{c.description}</span>
                    </button>
                  ))}
                </div>
              )}
              <button onClick={() => act({ action: "research_anyway" })} disabled={busy} className="btn-ghost py-2">
                Research anyway
              </button>
            </div>
          )}

          {job.stage === "failed" && (
            <div className="mt-8 space-y-4">
              <p className="border-l-2 border-unconfirmed pl-4 text-sm text-unconfirmed">{job.error ?? "Research failed."}</p>
              <button onClick={() => act({ action: "retry" })} disabled={busy} className="btn-ghost py-2">
                <RotateCcw className="h-3.5 w-3.5" /> Retry
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
