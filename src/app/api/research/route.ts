import { after, NextResponse } from "next/server";
import { z } from "zod/v4";
import { clientKey, getUser } from "@/lib/auth";
import { getCatalogue, matchScore } from "@/lib/data/catalogue";
import { createJob, findActiveJob, latestProfile, updateJob } from "@/lib/data/store";
import { canResearch, configIssues } from "@/lib/env";
import { checkResearchAllowed } from "@/lib/research/limits";
import { publicJob } from "@/lib/research/public";
import { advanceJob } from "@/lib/research/runner";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const Body = z.object({
  query: z.string().trim().min(2, "Enter at least two characters.").max(120, "That query is too long."),
  mode: z.enum(["quick", "detailed", "academic"]).default("detailed"),
  /** Set when refreshing a saved profile or when the user picked a candidate. */
  designerSlug: z.string().max(120).optional(),
  chosenIdentity: z.string().max(200).optional(),
  /** Research even if a saved profile exists. */
  force: z.boolean().optional(),
});

export async function POST(req: Request) {
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (e) {
    const msg = e instanceof z.ZodError ? e.issues[0]?.message : "Invalid request.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  // Step 1–2: check the database first and offer the saved profile.
  if (!body.force) {
    const cat = await getCatalogue();
    const scored = cat.designers
      .map((d) => ({ d, s: Math.max(matchScore(body.query, d.name), ...(d.aka ?? []).map((a) => matchScore(body.query, a))) }))
      .sort((a, b) => b.s - a.s);
    // An exact name, or a surname that matches exactly one designer, counts as a saved profile.
    const strong = scored.filter((x) => x.s >= 60);
    const hit = scored[0]?.s >= 90 ? scored[0] : strong.length === 1 ? strong[0] : null;
    if (hit) {
      const profile = await latestProfile(hit.d.slug);
      return NextResponse.json({ existing: { slug: hit.d.slug, name: hit.d.name, origin: hit.d.origin, profileId: profile?.id ?? null, researchedAt: profile?.researchedAt ?? null } });
    }
  }

  if (!canResearch()) {
    const issue = configIssues().find((i) => i.key === "GEMINI_API_KEY" || i.key === "TAVILY_API_KEY");
    return NextResponse.json({ error: "AI research is not configured on this deployment.", config: issue }, { status: 503 });
  }

  const user = await getUser();
  const key = await clientKey();

  // Reuse an identical job already running (avoids duplicate spend).
  const active = await findActiveJob(body.chosenIdentity ?? body.query, body.mode);
  if (active) return NextResponse.json({ job: publicJob(active) });

  const blocked = await checkResearchAllowed({ userId: user?.id, isAdmin: user?.isAdmin, clientKey: key, mode: body.mode });
  if (blocked) return NextResponse.json({ error: blocked }, { status: 429 });

  try {
    const job = await createJob(
      {
        query: body.chosenIdentity ?? body.query,
        mode: body.mode,
        stage: "queued",
        progress: 0,
        message: "Queued",
        chosenIdentity: body.chosenIdentity ?? null,
        designerSlug: body.designerSlug ?? null,
        userId: user?.id ?? null,
      },
      key,
    );
    await updateJob(job.id, { scratch: { clientKey: key } as never });
    after(() => advanceJob(job.id));
    return NextResponse.json({ job: publicJob(job) }, { status: 202 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not start research." }, { status: 500 });
  }
}
