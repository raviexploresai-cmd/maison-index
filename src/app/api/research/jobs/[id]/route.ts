import { after, NextResponse } from "next/server";
import { z } from "zod/v4";
import { getUser } from "@/lib/auth";
import { getJob, updateJob } from "@/lib/data/store";
import { publicJob } from "@/lib/research/public";
import { advanceJob, isStale } from "@/lib/research/runner";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(_req: Request, ctx: RouteContext<"/api/research/jobs/[id]">) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "Unknown job." }, { status: 404 });
  const job = await getJob(id);
  if (!job) return NextResponse.json({ error: "Unknown job." }, { status: 404 });
  // Resume a job whose worker stopped (serverless timeout, deploy, crash).
  if (isStale(job)) after(() => advanceJob(id));
  return NextResponse.json({ job: publicJob(job) });
}

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("choose"), identity: z.string().trim().min(2).max(200) }),
  z.object({ action: z.literal("retry") }),
  z.object({ action: z.literal("research_anyway") }),
]);

/** Resolve disambiguation, retry a failed job, or research a non-designer query anyway. */
export async function POST(req: Request, ctx: RouteContext<"/api/research/jobs/[id]">) {
  const { id } = await ctx.params;
  const parsed = Action.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  const job = await getJob(id);
  if (!job) return NextResponse.json({ error: "Unknown job." }, { status: 404 });
  const user = await getUser();
  if (job.userId && job.userId !== user?.id && !user?.isAdmin) return NextResponse.json({ error: "Not your job." }, { status: 403 });

  const a = parsed.data;
  if (a.action === "choose") {
    if (job.stage !== "needs_disambiguation" && job.stage !== "not_a_designer") return NextResponse.json({ error: "This job does not need a choice." }, { status: 409 });
    await updateJob(id, { stage: "queued", chosenIdentity: a.identity, progress: 5, message: `Researching ${a.identity}`, error: null });
  } else if (a.action === "research_anyway") {
    if (job.stage !== "not_a_designer") return NextResponse.json({ error: "Nothing to override." }, { status: 409 });
    await updateJob(id, { stage: "queued", chosenIdentity: job.chosenIdentity ?? job.query, progress: 5, message: "Researching anyway", error: null });
  } else {
    if (job.stage !== "failed") return NextResponse.json({ error: "Only failed jobs can be retried." }, { status: 409 });
    await updateJob(id, { stage: job.scratch?.sources?.length ? "gathering" : "queued", attempts: 0, error: null, message: "Retrying…" });
  }
  after(() => advanceJob(id));
  const fresh = await getJob(id);
  return NextResponse.json({ job: fresh ? publicJob(fresh) : null });
}
