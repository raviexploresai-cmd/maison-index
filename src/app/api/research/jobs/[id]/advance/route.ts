import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { advanceJob, workerSecret } from "@/lib/research/runner";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Internal: continues a long research job in a fresh invocation. */
export async function POST(req: Request, ctx: RouteContext<"/api/research/jobs/[id]/advance">) {
  const given = Buffer.from(req.headers.get("x-worker-secret") ?? "");
  const expected = Buffer.from(workerSecret());
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await ctx.params;
  await advanceJob(id);
  return NextResponse.json({ ok: true });
}
