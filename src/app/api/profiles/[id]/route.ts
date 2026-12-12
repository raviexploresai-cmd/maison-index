import { NextResponse } from "next/server";
import { getProfile } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: RouteContext<"/api/profiles/[id]">) {
  const { id } = await ctx.params;
  const p = await getProfile(id);
  if (!p || p.reviewState === "rejected") return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  return NextResponse.json({ profile: p });
}
