import { NextResponse } from "next/server";
import { supabaseUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Completes magic-link and email-confirmation sign-in. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/workspace";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/workspace";
  const db = await supabaseUser();
  if (code && db) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(safeNext, url.origin));
  }
  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}
