import "server-only";
import type { Designer, ResearchJob, ResearchProfile, Source } from "../types";
import { supabaseService } from "../supabase/server";
import { memory } from "./memory";

/**
 * Persistence for research jobs, AI profiles and AI-created designer records.
 * Uses Supabase (service role, server-only) when configured, else memory.
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
const jobFromRow = (r: any): ResearchJob => ({
  id: r.id, query: r.query, mode: r.mode, stage: r.stage, progress: r.progress, message: r.message ?? "",
  candidates: r.candidates ?? undefined, chosenIdentity: r.chosen_identity, designerSlug: r.designer_slug,
  profileId: r.profile_id, error: r.error, attempts: r.attempts, userId: r.user_id, createdAt: r.created_at,
  updatedAt: r.updated_at, scratch: r.scratch,
});
const profileFromRow = (r: any): ResearchProfile => ({
  id: r.id, designerSlug: r.designer_slug, subjectName: r.subject_name, mode: r.mode, researchedAt: r.researched_at,
  model: r.model, status: r.status, reviewState: r.review_state, sections: r.sections ?? [], sources: r.sources ?? [],
  contradictions: r.contradictions ?? [], researchGaps: r.research_gaps ?? [],
  citationReport: r.citation_report ?? { total: 0, valid: 0, removed: 0, notes: [] }, version: r.version,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export const usingDatabase = () => Boolean(supabaseService());

export async function createJob(job: Omit<ResearchJob, "id" | "createdAt" | "updatedAt" | "attempts">, clientKey: string): Promise<ResearchJob> {
  const db = supabaseService();
  const now = new Date().toISOString();
  if (!db) {
    const j: ResearchJob = { ...job, id: crypto.randomUUID(), attempts: 0, createdAt: now, updatedAt: now };
    memory().jobs.set(j.id, j);
    return j;
  }
  const { data, error } = await db
    .from("research_jobs")
    .insert({
      query: job.query, mode: job.mode, stage: job.stage, progress: job.progress, message: job.message,
      chosen_identity: job.chosenIdentity ?? null, designer_slug: job.designerSlug ?? null, user_id: job.userId ?? null,
      client_key: clientKey,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Could not create research job: ${error.message}${/invalid path|not found|relation .* does not exist|schema cache/i.test(error.message) ? " (check that NEXT_PUBLIC_SUPABASE_URL is just https://<project>.supabase.co and that 0001_init.sql was run in the Supabase SQL Editor)" : /invalid api key|jwt|unauthorized/i.test(error.message) ? " (check SUPABASE_SECRET_KEY in Vercel)" : ""}`);
  return jobFromRow(data);
}

export async function getJob(id: string): Promise<ResearchJob | null> {
  const db = supabaseService();
  if (!db) return memory().jobs.get(id) ?? null;
  const { data } = await db.from("research_jobs").select("*").eq("id", id).maybeSingle();
  return data ? jobFromRow(data) : null;
}

export async function updateJob(id: string, patch: Partial<ResearchJob>): Promise<void> {
  const db = supabaseService();
  const now = new Date().toISOString();
  if (!db) {
    const j = memory().jobs.get(id);
    if (j) memory().jobs.set(id, { ...j, ...patch, updatedAt: now });
    return;
  }
  const row: Record<string, unknown> = { updated_at: now };
  const map: Record<string, string> = {
    stage: "stage", progress: "progress", message: "message", candidates: "candidates", chosenIdentity: "chosen_identity",
    designerSlug: "designer_slug", profileId: "profile_id", error: "error", attempts: "attempts", scratch: "scratch", mode: "mode",
  };
  for (const [k, v] of Object.entries(patch)) if (map[k]) row[map[k]] = v;
  const { error } = await db.from("research_jobs").update(row).eq("id", id);
  if (error) console.error("[store] updateJob failed", error.message);
}

/** Claims a short exclusive lease on a job so only one worker advances it at a time. */
export async function acquireLease(id: string, seconds: number): Promise<boolean> {
  const db = supabaseService();
  const now = new Date();
  const until = new Date(now.getTime() + seconds * 1000).toISOString();
  if (!db) {
    const m = memory() as unknown as { leases?: Map<string, number> };
    m.leases ??= new Map();
    const cur = m.leases.get(id) ?? 0;
    if (cur > now.getTime()) return false;
    m.leases.set(id, now.getTime() + seconds * 1000);
    return true;
  }
  const { data } = await db
    .from("research_jobs")
    .update({ lease_until: until })
    .eq("id", id)
    .or(`lease_until.is.null,lease_until.lt.${now.toISOString()}`)
    .select("id");
  return Boolean(data?.length);
}

export async function releaseLease(id: string) {
  const db = supabaseService();
  if (!db) {
    (memory() as unknown as { leases?: Map<string, number> }).leases?.delete(id);
    return;
  }
  await db.from("research_jobs").update({ lease_until: null }).eq("id", id);
}

export async function countRecentJobs(by: { userId?: string | null; clientKey: string }, sinceMs: number): Promise<number> {
  const db = supabaseService();
  const since = new Date(Date.now() - sinceMs).toISOString();
  if (!db) return [...memory().jobs.values()].filter((j) => j.createdAt >= since && (by.userId ? j.userId === by.userId : true)).length;
  let q = db.from("research_jobs").select("id", { count: "exact", head: true }).gte("created_at", since);
  q = by.userId ? q.eq("user_id", by.userId) : q.eq("client_key", by.clientKey).is("user_id", null);
  const { count } = await q;
  return count ?? 0;
}

export async function findActiveJob(query: string, mode: string): Promise<ResearchJob | null> {
  const db = supabaseService();
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const active = ["queued", "identifying", "gathering", "synthesizing", "validating"];
  if (!db)
    return [...memory().jobs.values()].find((j) => j.query.toLowerCase() === query.toLowerCase() && j.mode === mode && active.includes(j.stage) && j.updatedAt >= since) ?? null;
  const { data } = await db.from("research_jobs").select("*").ilike("query", query).eq("mode", mode).in("stage", active).gte("updated_at", since).limit(1);
  return data?.[0] ? jobFromRow(data[0]) : null;
}

export async function saveProfile(p: ResearchProfile, userId?: string | null): Promise<ResearchProfile> {
  const db = supabaseService();
  if (!db) {
    memory().profiles.set(p.id, p);
    return p;
  }
  const { data, error } = await db
    .from("research_profiles")
    .insert({
      id: p.id, designer_slug: p.designerSlug, subject_name: p.subjectName, mode: p.mode, model: p.model, status: p.status,
      review_state: p.reviewState, sections: p.sections, sources: p.sources, contradictions: p.contradictions,
      research_gaps: p.researchGaps, citation_report: p.citationReport, version: p.version, researched_at: p.researchedAt,
      created_by: userId ?? null,
    })
    .select("*")
    .single();
  if (error) throw new Error(`Could not save profile: ${error.message}`);
  // Normalised claims and sources for querying and admin review.
  const claims = p.sections.flatMap((s) => s.claims.map((c) => ({ profile_id: p.id, section_key: s.key, claim: c.text, status: c.status, source_ids: c.sourceIds })));
  if (claims.length) await db.from("research_claims").insert(claims);
  await upsertSources(p.sources.map((s) => ({ ...s, id: `${p.id.slice(0, 8)}-${s.id}` })));
  await db.from("profile_updates").insert({ profile_id: p.id, designer_slug: p.designerSlug, action: "generated", actor: userId ?? null, note: `${p.mode} study` });
  return profileFromRow(data);
}

export async function upsertSources(sources: Source[]) {
  const db = supabaseService();
  if (!db) {
    memory().extraSources.push(...sources.filter((s) => !memory().extraSources.some((x) => x.id === s.id)));
    return;
  }
  if (!sources.length) return;
  await db.from("research_sources").upsert(
    sources.map((s) => ({ id: s.id, title: s.title, publisher: s.publisher, author: s.author ?? null, published_at: s.publishedAt ?? null, url: s.url, source_type: s.type, accessed_at: s.accessedAt })),
    { onConflict: "id", ignoreDuplicates: true },
  );
}

export async function getProfile(id: string): Promise<ResearchProfile | null> {
  const db = supabaseService();
  if (!db) return memory().profiles.get(id) ?? null;
  const { data } = await db.from("research_profiles").select("*").eq("id", id).maybeSingle();
  return data ? profileFromRow(data) : null;
}

export async function latestProfile(designerSlug: string, opts: { includeRejected?: boolean } = {}): Promise<ResearchProfile | null> {
  const db = supabaseService();
  if (!db) {
    return (
      [...memory().profiles.values()]
        .filter((p) => p.designerSlug === designerSlug && (opts.includeRejected || !["rejected", "archived"].includes(p.reviewState)))
        .sort((a, b) => b.researchedAt.localeCompare(a.researchedAt))[0] ?? null
    );
  }
  let q = db.from("research_profiles").select("*").eq("designer_slug", designerSlug);
  if (!opts.includeRejected) q = q.in("review_state", ["pending", "approved"]);
  const { data } = await q.order("researched_at", { ascending: false }).limit(1);
  return data?.[0] ? profileFromRow(data[0]) : null;
}

export async function profileHistory(designerSlug: string) {
  const db = supabaseService();
  if (!db)
    return [...memory().profiles.values()].filter((p) => p.designerSlug === designerSlug).map((p) => ({ id: p.id, mode: p.mode, researchedAt: p.researchedAt, reviewState: p.reviewState, version: p.version }));
  const { data } = await db.from("research_profiles").select("id, mode, researched_at, review_state, version").eq("designer_slug", designerSlug).order("researched_at", { ascending: false });
  return (data ?? []).map((r) => ({ id: r.id as string, mode: r.mode as string, researchedAt: r.researched_at as string, reviewState: r.review_state as string, version: r.version as number }));
}

export async function listProfiles(reviewState?: string, limit = 100): Promise<ResearchProfile[]> {
  const db = supabaseService();
  if (!db) return [...memory().profiles.values()].filter((p) => !reviewState || p.reviewState === reviewState).slice(0, limit);
  let q = db.from("research_profiles").select("*").order("researched_at", { ascending: false }).limit(limit);
  if (reviewState) q = q.eq("review_state", reviewState);
  const { data } = await q;
  return (data ?? []).map(profileFromRow);
}

export async function upsertAiDesigner(d: Designer): Promise<void> {
  const db = supabaseService();
  if (!db) {
    const m = memory();
    m.aiDesigners = [...m.aiDesigners.filter((x) => x.slug !== d.slug), d];
    return;
  }
  const { data: existing } = await db.from("designers").select("slug, origin, status").eq("slug", d.slug).maybeSingle();
  if (existing && existing.origin === "curated" && existing.status !== "stub") return; // never overwrite curated records
  await db.from("designers").upsert(
    {
      slug: d.slug, name: d.name, aka: d.aka ?? [], nationality: d.nationality, country: d.country, born: d.born, died: d.died,
      education: d.education, capitals: d.capitals, categories: d.categories, career_stage: d.careerStage, period: d.period,
      intro: d.intro, source_ids: d.sourceIds, verification: "ai_researched_draft", origin: existing ? existing.origin : "ai",
      status: "published", updated_at: new Date().toISOString(),
    },
    { onConflict: "slug" },
  );
}

export async function logUsage(e: { userId?: string | null; clientKey: string; kind: string; model?: string; inputTokens?: number; outputTokens?: number; webSearches?: number; webFetches?: number }) {
  // Approximate cost for monitoring only. Free setup (Gemini free tier + Tavily free credits): $0.
  // Claude upgrade: Opus 5.5 $4 / $20 per MTok; web search $10 per 1,000 searches.
  const free = !e.model?.startsWith("claude");
  const cost = free ? 0 : ((e.inputTokens ?? 0) * 4 + (e.outputTokens ?? 0) * 20) / 1_000_000 + (e.webSearches ?? 0) * 0.01;
  const db = supabaseService();
  if (!db) {
    memory().usage.push({ key: e.userId ?? e.clientKey, at: Date.now(), kind: e.kind });
    return;
  }
  await db.from("usage_events").insert({
    user_id: e.userId ?? null, client_key: e.clientKey, kind: e.kind, model: e.model, input_tokens: e.inputTokens ?? 0,
    output_tokens: e.outputTokens ?? 0, web_searches: e.webSearches ?? 0, web_fetches: e.webFetches ?? 0, est_cost_usd: cost,
  });
}

export async function logError(scope: string, message: string, detail?: unknown) {
  console.error(`[${scope}]`, message, detail ?? "");
  const db = supabaseService();
  if (db) await db.from("error_log").insert({ scope, message: message.slice(0, 2000), detail: detail ? JSON.parse(JSON.stringify(detail)) : null });
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const db = supabaseService();
  if (!db) return fallback;
  const { data } = await db.from("app_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value as T) ?? fallback;
}

/** Estimated spend (USD) on AI calls since the first day of the current month. */
export async function monthSpend(): Promise<number> {
  const db = supabaseService();
  if (!db) return 0;
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const { data } = await db.from("usage_events").select("est_cost_usd").gte("created_at", start.toISOString()).limit(100000);
  return (data ?? []).reduce((a, r) => a + Number(r.est_cost_usd ?? 0), 0);
}

export async function setSetting(key: string, value: unknown) {
  const db = supabaseService();
  if (!db) throw new Error("Settings need Supabase to be configured.");
  const { error } = await db.from("app_settings").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

/** Counts usage events of a kind for a user (or anonymous client) since a time. */
export async function countUsage(kind: string, by: { userId?: string | null; clientKey: string }, sinceMs: number): Promise<number> {
  const db = supabaseService();
  const since = Date.now() - sinceMs;
  if (!db) return memory().usage.filter((u) => u.kind === kind && u.at >= since && u.key === (by.userId ?? by.clientKey)).length;
  let q = db.from("usage_events").select("id", { count: "exact", head: true }).eq("kind", kind).gte("created_at", new Date(since).toISOString());
  q = by.userId ? q.eq("user_id", by.userId) : q.eq("client_key", by.clientKey).is("user_id", null);
  const { count } = await q;
  return count ?? 0;
}
