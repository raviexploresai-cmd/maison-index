import type { ResearchJob } from "../types";

/** The job fields that are safe to send to the browser. */
export function publicJob(j: ResearchJob) {
  return {
    id: j.id, query: j.query, mode: j.mode, stage: j.stage, progress: j.progress, message: j.message,
    candidates: j.candidates ?? [], chosenIdentity: j.chosenIdentity ?? null, designerSlug: j.designerSlug ?? null,
    profileId: j.profileId ?? null, error: j.error ?? null, attempts: j.attempts, createdAt: j.createdAt, updatedAt: j.updatedAt,
  };
}
export type PublicJob = ReturnType<typeof publicJob>;
