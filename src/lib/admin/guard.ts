import "server-only";
import { NextResponse } from "next/server";
import { getUser } from "../auth";
import { supabaseService } from "../supabase/server";

export async function requireAdmin() {
  const user = await getUser();
  if (!user) return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) } as const;
  if (!user.isAdmin) return { error: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) } as const;
  const db = supabaseService();
  if (!db) return { error: NextResponse.json({ error: "SUPABASE_SECRET_KEY is not configured." }, { status: 503 }) } as const;
  return { user, db } as const;
}
