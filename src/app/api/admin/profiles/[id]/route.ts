import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { requireAdmin } from "@/lib/admin/guard";

export const dynamic = "force-dynamic";

const VER = z.enum(["verified", "partially_verified", "unconfirmed", "analytical_interpretation", "ai_researched_draft"]);
const Body = z.object({
  action: z.enum(["approve", "reject", "archive", "pending", "correct"]),
  note: z.string().max(4000).optional(),
  /** Corrections: section summaries and claim/item statuses. */
  sections: z
    .array(z.object({ key: z.string(), summary: z.string().max(20000).optional(), claimStatuses: z.array(VER).optional(), itemStatuses: z.array(VER).optional() }))
    .optional(),
});

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/profiles/[id]">) {
  const a = await requireAdmin();
  if ("error" in a) return a.error;
  const { id } = await ctx.params;
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { data: prof, error: e1 } = await a.db.from("research_profiles").select("*").eq("id", id).maybeSingle();
  if (e1 || !prof) return NextResponse.json({ error: "Profile not found." }, { status: 404 });

  const patch: Record<string, unknown> = { reviewed_by: a.user.id, reviewed_at: new Date().toISOString(), review_note: p.data.note ?? null };
  const map = { approve: "approved", reject: "rejected", archive: "archived", pending: "pending" } as const;
  if (p.data.action !== "correct") patch.review_state = map[p.data.action];
  if (p.data.action === "approve") patch.status = "partially_verified";
  if (p.data.sections?.length) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sections = (prof.sections as any[]).map((s) => {
      const c = p.data.sections!.find((x) => x.key === s.key);
      if (!c) return s;
      return {
        ...s,
        summary: c.summary ?? s.summary,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        claims: (s.claims ?? []).map((cl: any, i: number) => ({ ...cl, status: c.claimStatuses?.[i] ?? cl.status })),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        items: (s.items ?? []).map((it: any, i: number) => ({ ...it, status: c.itemStatuses?.[i] ?? it.status })),
      };
    });
    patch.sections = sections;
    patch.version = (prof.version ?? 1) + 1;
  }
  const { error } = await a.db.from("research_profiles").update(patch).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  // An approved AI profile publishes its AI-created designer record.
  if (p.data.action === "approve") await a.db.from("designers").update({ verification: "partially_verified", status: "published" }).eq("slug", prof.designer_slug).eq("origin", "ai");
  if (p.data.action === "reject") {
    const { count } = await a.db.from("research_profiles").select("id", { count: "exact", head: true }).eq("designer_slug", prof.designer_slug).neq("review_state", "rejected");
    if (!count) await a.db.from("designers").update({ status: "archived" }).eq("slug", prof.designer_slug).eq("origin", "ai");
  }
  await a.db.from("profile_updates").insert({ profile_id: id, designer_slug: prof.designer_slug, action: p.data.action, actor: a.user.id, note: p.data.note ?? null });
  return NextResponse.json({ ok: true });
}
