import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/guard";
import { coerceRow, TABLES } from "@/lib/admin/tables";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const a = await requireAdmin();
  if ("error" in a) return a.error;
  const u = new URL(req.url).searchParams;
  const spec = TABLES[u.get("table") ?? ""];
  if (!spec) return NextResponse.json({ error: "Unknown table." }, { status: 400 });
  let q = a.db.from(spec.table).select("*").order(spec.order, { ascending: true }).limit(1000);
  const term = u.get("q");
  if (term) q = q.ilike(spec.title, `%${term.replace(/[%_]/g, "")}%`);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rows: data });
}

export async function POST(req: Request) {
  const a = await requireAdmin();
  if ("error" in a) return a.error;
  const body = (await req.json().catch(() => null)) as { table?: string; row?: Record<string, unknown>; id?: string } | null;
  const spec = TABLES[body?.table ?? ""];
  if (!spec || !body?.row) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { row, error } = coerceRow(spec, body.row);
  if (error) return NextResponse.json({ error }, { status: 400 });
  if ("updated_at" in spec.columns || ["designers", "fashion_houses", "designer_positions", "collections"].includes(spec.table)) row.updated_at = new Date().toISOString();
  let res;
  if (spec.key === "id" && body.id) res = await a.db.from(spec.table).update(row).eq("id", body.id).select("*").single();
  else if (spec.table === "designer_design_languages") res = await a.db.from(spec.table).upsert(row, { onConflict: "designer_slug,concept_slug" }).select("*").single();
  else if (spec.key !== "id") res = await a.db.from(spec.table).upsert(row, { onConflict: spec.key }).select("*").single();
  else res = await a.db.from(spec.table).insert(row).select("*").single();
  if (res.error) return NextResponse.json({ error: res.error.message }, { status: 500 });
  await a.db.from("profile_updates").insert({ action: `edit:${spec.table}`, actor: a.user.id, note: String(row[spec.title] ?? row[spec.key] ?? ""), designer_slug: (row.designer_slug as string) ?? (spec.table === "designers" ? (row.slug as string) : null) });
  return NextResponse.json({ row: res.data });
}

export async function DELETE(req: Request) {
  const a = await requireAdmin();
  if ("error" in a) return a.error;
  const u = new URL(req.url).searchParams;
  const spec = TABLES[u.get("table") ?? ""];
  const key = u.get("key");
  if (!spec || !key) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  let q = a.db.from(spec.table).delete().eq(spec.key, key);
  if (spec.table === "designer_design_languages") q = q.eq("concept_slug", u.get("concept") ?? "");
  const { error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await a.db.from("profile_updates").insert({ action: `delete:${spec.table}`, actor: a.user.id, note: key });
  return NextResponse.json({ ok: true });
}
