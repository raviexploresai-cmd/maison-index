import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { parse, workspaceDb } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET() {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const { data, error } = await w.db.from("research_lists").select("*, research_list_items(*)").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ lists: data });
}

export async function POST(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const p = await parse(req, z.object({ name: z.string().trim().min(1, "Name the list.").max(120), description: z.string().max(1000).optional() }));
  if ("error" in p) return p.error;
  const { data, error } = await w.db.from("research_lists").insert({ user_id: w.user.id, name: p.data.name, description: p.data.description ?? null }).select("*").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ list: data });
}

export async function DELETE(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const { error } = await w.db.from("research_lists").delete().eq("id", new URL(req.url).searchParams.get("id") ?? "");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
