import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Synthesis } from "@/lib/research/schema";

// Replace only the network-bound steps; validation and storage run for real (in memory mode).
vi.mock("@/lib/research/pipeline", async (orig) => {
  const actual = await orig<typeof import("@/lib/research/pipeline")>();
  const src = (id: string, url: string) => ({ id, title: id, publisher: "Pub", url, type: "press" as const, accessedAt: "2026-12-12" });
  return {
    ...actual,
    identify: vi.fn(async (q: string) =>
      q === "Ambiguous"
        ? { outcome: "ambiguous", candidates: [{ name: "A One", description: "", isFashionDesigner: true, confidence: "medium", disambiguator: "Paris" }, { name: "A Two", description: "", isFashionDesigner: true, confidence: "medium", disambiguator: "Milan" }], explanation: "Two people", notes: "", sources: [] }
        : q === "A Footballer"
          ? { outcome: "not_a_designer", candidates: [], explanation: "This is a footballer.", notes: "", sources: [] }
          : { outcome: "single", candidates: [{ name: "Test Person", description: "", isFashionDesigner: true, confidence: "high", disambiguator: "designer" }], explanation: "", notes: "id notes", sources: [] },
    ),
    gatherBrief: vi.fn(async (_job, i: number, existing: ReturnType<typeof src>[]) => ({ notes: `brief ${i} [S1]`, sources: [...existing.filter((s) => s.id !== "S1"), src("S1", "https://example.com/1")] })),
    synthesize: vi.fn(async (): Promise<Synthesis> => ({
      identity: { fullName: "Test Person", isFashionDesigner: true, nationality: "French", country: "France", born: "1980", died: "", education: [], capitals: ["Paris"], categories: ["luxury"], careerStage: "established", period: "2005–present", intro: "A test designer." },
      sections: [{ key: "identity", summary: "Intro", claims: [{ text: "Born 1980", status: "verified", sourceIds: ["S1"] }, { text: "Invented", status: "verified", sourceIds: ["S7"] }], fields: [], items: [], missing: [] }],
      contradictions: [],
      researchGaps: ["Early career"],
    })),
  };
});

import { createJob, getJob, getProfile } from "@/lib/data/store";
import { advanceJob } from "@/lib/research/runner";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
});

const make = (query: string, mode: "quick" | "detailed" = "quick") => createJob({ query, mode, stage: "queued", progress: 0, message: "", userId: null }, "test");

describe("research job runner (TEST 3, 8, 10, 11)", () => {
  it("runs a quick study end to end and stores a validated AI draft", async () => {
    const job = await make("Test Person");
    await advanceJob(job.id);
    const done = (await getJob(job.id))!;
    expect(done.stage).toBe("complete");
    expect(done.progress).toBe(100);
    const p = (await getProfile(done.profileId!))!;
    expect(p.status).toBe("ai_researched_draft");
    expect(p.sections).toHaveLength(10);
    expect(p.citationReport.removed).toBe(1);
    expect(p.sections[0].claims[1].status).toBe("unconfirmed");
  });
  it("asks the user to choose when a name is ambiguous, then continues", async () => {
    const job = await make("Ambiguous");
    await advanceJob(job.id);
    const j = (await getJob(job.id))!;
    expect(j.stage).toBe("needs_disambiguation");
    expect(j.candidates).toHaveLength(2);
  });
  it("does not create a designer profile for a non-designer", async () => {
    const job = await make("A Footballer");
    await advanceJob(job.id);
    const j = (await getJob(job.id))!;
    expect(j.stage).toBe("not_a_designer");
    expect(j.profileId).toBeFalsy();
  });
  it("detailed mode runs every research pass", async () => {
    const job = await make("Test Person", "detailed");
    await advanceJob(job.id);
    expect((await getJob(job.id))!.stage).toBe("complete");
  });
});
