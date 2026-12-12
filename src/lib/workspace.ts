import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { hasSupabase } from "./env";
import { supabaseUser } from "./supabase/server";

/** Returns a user-bound Supabase client (RLS keeps notes private) or an error response. */
export async function workspaceDb() {
  if (!hasSupabase())
    return { error: NextResponse.json({ error: "Personal workspace needs Supabase to be configured on this deployment." }, { status: 503 }) } as const;
  const db = (await supabaseUser())!;
  const { data } = await db.auth.getUser();
  if (!data.user) return { error: NextResponse.json({ error: "Sign in to use your workspace." }, { status: 401 }) } as const;
  return { db, user: data.user } as const;
}

export async function parse<T extends z.ZodType>(req: Request, schema: T): Promise<{ data: z.infer<T> } | { error: NextResponse }> {
  const r = schema.safeParse(await req.json().catch(() => null));
  if (!r.success) return { error: NextResponse.json({ error: r.error.issues[0]?.message ?? "Invalid request." }, { status: 400 }) };
  return { data: r.data };
}

export const TargetType = z.enum(["designer", "house", "collection", "concept", "profile", "note"]);
export const NoteTarget = z.enum(["designer", "house", "collection", "concept", "assistant", "general"]);
export const ResearchStatus = z.enum(["to_study", "studying", "completed", "revisit"]);
export const NoteCategory = z.enum(["construction", "silhouette", "textiles", "styling", "colour", "techniques", "references", "general"]);

/** Server-side lookup of a bookmark for the signed-in user (for initial button state). */
export async function bookmarkFor(targetType: string, targetId: string): Promise<{ id: string; status: string | null } | null> {
  if (!hasSupabase()) return null;
  const db = await supabaseUser();
  if (!db) return null;
  const { data } = await db.from("bookmarks").select("id,status").eq("target_type", targetType).eq("target_id", targetId).maybeSingle();
  return data ?? null;
}
