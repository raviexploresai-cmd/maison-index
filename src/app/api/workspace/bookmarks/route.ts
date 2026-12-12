import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { parse, ResearchStatus, TargetType, workspaceDb } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET() {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const { data, error } = await w.db.from("bookmarks").select("*").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ bookmarks: data });
}

const Upsert = z.object({ targetType: TargetType, targetId: z.string().min(1).max(200), label: z.string().max(200).optional(), status: ResearchStatus.nullable().optional() });

export async function POST(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const p = await parse(req, Upsert);
  if ("error" in p) return p.error;
  const { data, error } = await w.db
    .from("bookmarks")
    .upsert({ user_id: w.user.id, target_type: p.data.targetType, target_id: p.data.targetId, label: p.data.label ?? null, status: p.data.status ?? "to_study" }, { onConflict: "user_id,target_type,target_id" })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ bookmark: data });
}

export async function PATCH(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const p = await parse(req, z.object({ id: z.uuid(), status: ResearchStatus.nullable() }));
  if ("error" in p) return p.error;
  const { error } = await w.db.from("bookmarks").update({ status: p.data.status }).eq("id", p.data.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const u = new URL(req.url).searchParams;
  const id = u.get("id");
  const q = w.db.from("bookmarks").delete();
  const { error } = id ? await q.eq("id", id) : await q.eq("target_type", u.get("targetType") ?? "").eq("target_id", u.get("targetId") ?? "");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
