import type { Designer, ResearchJob, ResearchProfile, Source } from "../types";

/**
 * In-process fallback store used only when Supabase is not configured
 * (local development / credential-less preview). Data is lost on restart and
 * is not shared between serverless instances; the UI says so.
 */
interface MemoryStore {
  jobs: Map<string, ResearchJob>;
  profiles: Map<string, ResearchProfile>;
  aiDesigners: Designer[];
  extraSources: Source[];
  usage: { key: string; at: number; kind: string }[];
}

const g = globalThis as unknown as { __atelierMemory?: MemoryStore };

export function memory(): MemoryStore {
  if (!g.__atelierMemory) {
    g.__atelierMemory = { jobs: new Map(), profiles: new Map(), aiDesigners: [], extraSources: [], usage: [] };
  }
  return g.__atelierMemory;
}
