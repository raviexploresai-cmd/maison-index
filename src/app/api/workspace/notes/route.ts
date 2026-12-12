import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { NoteCategory, NoteTarget, parse, workspaceDb } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const u = new URL(req.url).searchParams;
  let q = w.db.from("research_notes").select("*").order("updated_at", { ascending: false }).limit(500);
  if (u.get("targetType")) q = q.eq("target_type", u.get("targetType")!);
  if (u.get("targetId")) q = q.eq("target_id", u.get("targetId")!);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ notes: data });
}

const Create = z.object({
  targetType: NoteTarget.default("general"),
  targetId: z.string().max(200).nullable().optional(),
  kind: z.enum(["note", "observation", "assistant_answer"]).default("note"),
  category: NoteCategory.nullable().optional(),
  title: z.string().max(200).nullable().optional(),
  body: z.string().trim().min(1, "Write something first.").max(20000),
  citations: z.array(z.object({ title: z.string(), url: z.string() })).max(50).optional(),
});

export async function POST(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const p = await parse(req, Create);
  if ("error" in p) return p.error;
  const n = p.data;
  const { data, error } = await w.db
    .from("research_notes")
    .insert({ user_id: w.user.id, target_type: n.targetType, target_id: n.targetId ?? null, kind: n.kind, category: n.category ?? null, title: n.title ?? null, body: n.body, citations: n.citations ?? null })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ note: data });
}

export async function PATCH(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const p = await parse(req, z.object({ id: z.uuid(), title: z.string().max(200).nullable().optional(), body: z.string().trim().min(1).max(20000).optional(), category: NoteCategory.nullable().optional() }));
  if ("error" in p) return p.error;
  const { id, ...rest } = p.data;
  const { error } = await w.db.from("research_notes").update({ ...rest, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const w = await workspaceDb();
  if ("error" in w) return w.error;
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const { error } = await w.db.from("research_notes").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
