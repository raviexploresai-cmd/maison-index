import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { parse, workspaceDb } from "@/lib/workspace";

export const dynamic = "force-dynamic";

const Item = z.object({ listId: z.uuid(), targetType: z.string().min(1).max(40), targetId: z.string().min(1).max(200) });

export async function POST(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const p = await parse(req, Item);
  if ("error" in p) return p.error;
  // RLS only allows inserting into lists the user owns.
  const { error } = await w.db.from("research_list_items").upsert({ list_id: p.data.listId, target_type: p.data.targetType, target_id: p.data.targetId }, { onConflict: "list_id,target_type,target_id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const { error } = await w.db.from("research_list_items").delete().eq("id", new URL(req.url).searchParams.get("id") ?? "");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
