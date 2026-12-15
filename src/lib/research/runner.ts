import "server-only";
import { createHash } from "node:crypto";
import { describeAiError, emptyUsage, type UsageTally } from "../ai/claude";
import { activeModel } from "../ai/llm";
import { getCatalogue, matchScore, slugify } from "../data/catalogue";
import { acquireLease, getJob, logError, logUsage, releaseLease, saveProfile, updateJob, upsertAiDesigner } from "../data/store";
import { env } from "../env";
import type { ResearchJob, ResearchProfile, Source } from "../types";
import { designerFromSynthesis, gatherBrief, identify, synthesize, today, validate } from "./pipeline";
import { MODE_GUIDE, type Synthesis } from "./schema";

/**
 * Durable-enough job runner for serverless hosting.
 * - Each stage persists its output before the next begins.
 * - A lease stops two workers advancing the same job.
 * - If the time budget runs out, the runner hands off to a fresh invocation
 *   (self-continuation) and the status endpoint also resumes stale jobs.
 */

const TERMINAL = new Set(["complete", "failed", "needs_disambiguation", "not_a_designer"]);
const LEASE_SECONDS = 290;
const STAGE_BUDGET_MS = 170_000; // do not start a new stage after this much elapsed time

interface Scratch {
  identityNotes?: string;
  briefsDone?: number;
  dossier?: string;
  sources?: Source[];
  synthesis?: Synthesis;
  usage?: UsageTally;
  clientKey?: string;
}

export const workerSecret = () =>
  process.env.RESEARCH_WORKER_SECRET || createHash("sha256").update(`atelier:${env.supabaseSecretKey}:${env.anthropicKey}`).digest("hex").slice(0, 40);

export function isTerminal(job: ResearchJob) {
  return TERMINAL.has(job.stage);
}

export function isStale(job: ResearchJob) {
  return !isTerminal(job) && Date.now() - new Date(job.updatedAt).getTime() > 45_000;
}

export async function advanceJob(id: string): Promise<void> {
  if (!(await acquireLease(id, LEASE_SECONDS))) return; // another worker owns it
  const started = Date.now();
  let job = await getJob(id);
  if (!job) return;
  const scratch: Scratch = (job.scratch as Scratch) ?? {};
  const usage = scratch.usage ?? emptyUsage();
  const save = async (patch: Partial<ResearchJob>) => {
    scratch.usage = usage;
    await updateJob(id, { ...patch, scratch: scratch as ResearchJob["scratch"] });
    job = { ...(job as ResearchJob), ...patch };
  };

  try {
    while (!isTerminal(job) && Date.now() - started < STAGE_BUDGET_MS) {
      const guide = MODE_GUIDE[job.mode];

      if (job.stage === "queued" || job.stage === "identifying") {
        if (job.chosenIdentity) {
          await save({ stage: "gathering", progress: 10, message: `Researching ${job.chosenIdentity}` });
          continue;
        }
        await save({ stage: "identifying", progress: 5, message: "Identifying the correct individual…" });
        const idr = await identify(job.query, usage);
        scratch.identityNotes = idr.notes;
        const fashion = idr.candidates.filter((c) => c.isFashionDesigner);
        if (idr.outcome === "single" && fashion.length >= 1) {
          const c = fashion[0];
          await save({ stage: "gathering", progress: 12, chosenIdentity: `${c.name} (${c.disambiguator})`, candidates: idr.candidates, message: `Identified ${c.name}. Searching sources…` });
        } else if (idr.outcome === "not_a_designer") {
          await save({ stage: "not_a_designer", progress: 100, candidates: idr.candidates, message: idr.explanation });
        } else {
          await save({
            stage: "needs_disambiguation",
            progress: 100,
            candidates: idr.candidates,
            message: idr.outcome === "not_found" ? `No clear match was found for "${job.query}". Add details (house, country, era) to research further.` : idr.explanation || "Several people match this name. Choose the correct identity.",
          });
        }
        continue;
      }

      if (job.stage === "gathering") {
        const done = scratch.briefsDone ?? 0;
        if (done >= guide.briefs.length) {
          await save({ stage: "synthesizing", progress: 70, message: "Cross-checking facts and structuring the profile…" });
          continue;
        }
        await save({ message: `Searching and reading sources: ${guide.briefs[done].topic} (${done + 1}/${guide.briefs.length})`, progress: 12 + Math.round((done / guide.briefs.length) * 55) });
        const r = await gatherBrief(job, done, scratch.sources ?? [], usage);
        scratch.sources = r.sources;
        scratch.dossier = [scratch.dossier, r.notes].filter(Boolean).join("\n\n");
        scratch.briefsDone = done + 1;
        await save({ progress: 12 + Math.round(((done + 1) / guide.briefs.length) * 55), message: `Collected ${r.sources.length} sources so far` });
        continue;
      }

      if (job.stage === "synthesizing") {
        if (!scratch.sources?.length) throw new Error("No sources could be retrieved for this designer.");
        const syn = await synthesize(job, `${scratch.identityNotes ?? ""}\n\n${scratch.dossier ?? ""}`, scratch.sources, usage);
        scratch.synthesis = syn;
        await save({ stage: "validating", progress: 90, message: "Validating citations…" });
        continue;
      }

      if (job.stage === "validating") {
        const syn = scratch.synthesis!;
        const sources = scratch.sources ?? [];
        if (!syn.identity.isFashionDesigner) {
          await save({ stage: "not_a_designer", progress: 100, message: `${syn.identity.fullName} does not appear to be a fashion designer, so no designer profile was generated. ${syn.identity.intro}` });
          continue;
        }
        const { sections, report, usedSources } = validate(syn, sources);
        const cat = await getCatalogue();
        const existing = job.designerSlug ? cat.designers.find((d) => d.slug === job!.designerSlug) : cat.designers.find((d) => matchScore(syn.identity.fullName, d.name) >= 100);
        const slug = existing?.slug ?? slugify(syn.identity.fullName);
        if (!existing) await upsertAiDesigner(designerFromSynthesis(slug, syn, usedSources));
        const profile: ResearchProfile = {
          id: crypto.randomUUID(),
          designerSlug: slug,
          subjectName: syn.identity.fullName,
          mode: job.mode,
          researchedAt: new Date().toISOString(),
          model: activeModel(),
          status: "ai_researched_draft",
          reviewState: "pending",
          sections,
          sources: usedSources,
          contradictions: syn.contradictions.map((c) => ({ topic: c.topic, positions: c.positions.map((p) => ({ claim: p.claim, sourceIds: p.sourceIds.filter((id) => sources.some((s) => s.id === id)), date: p.date || null })), assessment: c.assessment })),
          researchGaps: syn.researchGaps,
          citationReport: report,
          version: 1,
        };
        const saved = await saveProfile(profile, job.userId);
        scratch.synthesis = undefined; // keep the row small once stored
        await save({ stage: "complete", progress: 100, designerSlug: slug, profileId: saved.id, message: `Research complete (${today()}).` });
        await logUsage({ userId: job.userId, clientKey: scratch.clientKey ?? "server", kind: `research_${job.mode}`, model: activeModel(), ...usage });
        continue;
      }

      break;
    }
  } catch (e) {
    const info = describeAiError(e);
    const attempts = (job.attempts ?? 0) + 1;
    await logError("research", info.message, { jobId: id, stage: job.stage, raw: e instanceof Error ? e.message : String(e) });
    if (info.retryable && attempts < 3) {
      await save({ attempts, message: `${info.message} Retrying automatically…`, error: null });
    } else {
      await save({ stage: "failed", attempts, error: info.message, message: info.config ? "Configuration required" : "Research failed" });
      await logUsage({ userId: job.userId, clientKey: scratch.clientKey ?? "server", kind: `research_${job.mode}_failed`, model: activeModel(), ...usage });
    }
  } finally {
    await releaseLease(id);
  }

  if (!isTerminal(job)) await continueElsewhere(id);
}

/** Hands the job to a fresh serverless invocation so long Academic studies can finish. */
async function continueElsewhere(id: string) {
  const base = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : env.siteUrl;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    await fetch(`${base}/api/research/jobs/${id}/advance`, { method: "POST", headers: { "x-worker-secret": workerSecret() }, signal: ctrl.signal }).catch(() => undefined);
    clearTimeout(t);
  } catch {
    // The status endpoint will resume the job on the next poll.
  }
}
