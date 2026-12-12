import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { requireAdmin } from "@/lib/admin/guard";

export const dynamic = "force-dynamic";

const Limits = z.object({
  daily_per_user: z.number().int().min(0).max(1000),
  daily_anonymous: z.number().int().min(0).max(1000),
  monthly_budget_usd: z.number().min(0).max(100000),
  academic_requires_login: z.boolean(),
  assistant_daily_per_user: z.number().int().min(0).max(5000),
  assistant_daily_anonymous: z.number().int().min(0).max(5000),
});

export async function POST(req: Request) {
  const a = await requireAdmin();
  if ("error" in a) return a.error;
  const p = Limits.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Invalid limits." }, { status: 400 });
  const { error } = await a.db.from("app_settings").upsert({ key: "research_limits", value: p.data, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
