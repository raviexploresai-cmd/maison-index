import { NextResponse } from "next/server";
import { configIssues, hasClaude, hasSupabase, hasSupabaseAdmin } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Reports which services are configured. Never returns secret values. */
export async function GET() {
  return NextResponse.json({ claude: hasClaude(), supabase: hasSupabase(), supabaseAdmin: hasSupabaseAdmin(), issues: configIssues() });
}
