/**
 * Central configuration and credential status. Nothing here is exposed to the
 * browser except the explicitly public Supabase URL and publishable key.
 */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5",
  searchProvider: (process.env.SEARCH_PROVIDER ?? "claude") as "claude" | "tavily",
  tavilyKey: process.env.TAVILY_API_KEY ?? "",
  adminEmails: (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Daily research jobs allowed per signed-in user (admin can override in settings). */
  defaultDailyResearchLimit: Number(process.env.DAILY_RESEARCH_LIMIT ?? 10),
  /** Daily research jobs allowed per anonymous IP. 0 disables anonymous research. */
  anonymousDailyResearchLimit: Number(process.env.ANON_DAILY_RESEARCH_LIMIT ?? 2),
};

export const hasSupabase = () => Boolean(env.supabaseUrl && env.supabasePublishableKey);
export const hasSupabaseAdmin = () => hasSupabase() && Boolean(env.supabaseSecretKey);
export const hasClaude = () => Boolean(env.anthropicKey);

export type ConfigIssue = { key: string; message: string; where: string };

export function configIssues(): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  if (!hasClaude())
    issues.push({
      key: "ANTHROPIC_API_KEY",
      message: "AI research and the assistant are disabled until a Claude API key is configured.",
      where: "Create a key at console.anthropic.com → API Keys, then add ANTHROPIC_API_KEY in Vercel → Project → Settings → Environment Variables.",
    });
  if (!hasSupabase())
    issues.push({
      key: "NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      message: "Accounts, saved research, notes and the admin dashboard need a Supabase project. Browsing uses the bundled curated dataset meanwhile.",
      where: "Supabase → Project Settings → API. Add both values in Vercel → Environment Variables.",
    });
  else if (!hasSupabaseAdmin())
    issues.push({
      key: "SUPABASE_SECRET_KEY",
      message: "Generated research cannot be stored without the server-only Supabase secret key.",
      where: "Supabase → Project Settings → API keys → Secret key. Add it in Vercel as SUPABASE_SECRET_KEY (never prefix with NEXT_PUBLIC_).",
    });
  if (env.searchProvider === "tavily" && !env.tavilyKey)
    issues.push({ key: "TAVILY_API_KEY", message: "SEARCH_PROVIDER is set to tavily but no TAVILY_API_KEY is configured.", where: "tavily.com → API keys" });
  return issues;
}

export class ConfigError extends Error {
  constructor(public issue: ConfigIssue) {
    super(issue.message);
    this.name = "ConfigError";
  }
}
