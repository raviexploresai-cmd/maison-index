import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { env } from "./env";
import { supabaseService, supabaseUser } from "./supabase/server";

export interface SessionUser {
  id: string;
  email: string;
  isAdmin: boolean;
}

/** Returns the signed-in user (verified with Supabase Auth), or null. */
export async function getUser(): Promise<SessionUser | null> {
  const db = await supabaseUser();
  if (!db) return null;
  try {
    const { data, error } = await db.auth.getUser();
    if (error || !data.user) return null;
    const email = (data.user.email ?? "").toLowerCase();
    let isAdmin = env.adminEmails.includes(email);
    if (!isAdmin) {
      const { data: row } = await db.from("users").select("role").eq("id", data.user.id).maybeSingle();
      isAdmin = row?.role === "admin";
    }
    // Keep the role column in step with ADMIN_EMAILS so RLS admin policies work.
    if (isAdmin && env.adminEmails.includes(email)) {
      await supabaseService()?.from("users").update({ role: "admin" }).eq("id", data.user.id).neq("role", "admin");
    }
    return { id: data.user.id, email, isAdmin };
  } catch {
    return null;
  }
}

/** A non-reversible key for anonymous rate limiting (hashed IP + user agent). */
export async function clientKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const ua = h.get("user-agent") ?? "";
  return createHash("sha256").update(`${ip}|${ua}`).digest("hex").slice(0, 24);
}
