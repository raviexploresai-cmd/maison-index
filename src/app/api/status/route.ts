import { NextResponse } from "next/server";
import { aiProvider, canResearch, configIssues, hasSupabase, hasSupabaseAdmin, webSearchProvider } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Reports which services are configured. Never returns secret values. */
export async function GET() {
  return NextResponse.json({ ai: aiProvider(), search: webSearchProvider(), research: canResearch(), supabase: hasSupabase(), supabaseAdmin: hasSupabaseAdmin(), issues: configIssues() });
}
