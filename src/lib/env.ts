import { normalizeSupabaseUrl } from "./supabase/url";

/**
 * Central configuration and credential status. Nothing here is exposed to the
 * browser except the explicitly public Supabase URL and publishable key.
 */
export const env = {
  supabaseUrl: normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseSecretKey: process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  anthropicKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5",
  /** "auto" (default): Claude if ANTHROPIC_API_KEY is set, otherwise free Gemini. */
  aiProvider: (process.env.AI_PROVIDER ?? "auto") as "auto" | "claude" | "gemini",
  geminiKey: process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite",
  searchProvider: (process.env.SEARCH_PROVIDER ?? "auto") as "auto" | "claude" | "tavily",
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
export const hasGemini = () => Boolean(env.geminiKey);
export const hasTavily = () => Boolean(env.tavilyKey);

/** Which language model serves AI features, or null when none is configured. */
export function aiProvider(): "claude" | "gemini" | null {
  if (env.aiProvider === "claude") return hasClaude() ? "claude" : null;
  if (env.aiProvider === "gemini") return hasGemini() ? "gemini" : null;
  return hasClaude() ? "claude" : hasGemini() ? "gemini" : null;
}

/** Which web search serves research: Claude's built-in search, or Tavily. */
export function webSearchProvider(): "claude" | "tavily" | null {
  const ai = aiProvider();
  if (env.searchProvider === "tavily" || ai !== "claude") return hasTavily() ? "tavily" : null;
  return "claude";
}

/** AI features that only need a language model (assistant without web, comparison). */
export const hasAI = () => aiProvider() !== null;
/** Full designer research needs a model and a web search. */
export const canResearch = () => aiProvider() !== null && webSearchProvider() !== null;

export type ConfigIssue = { key: string; message: string; where: string };

export function configIssues(): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  if (!aiProvider())
    issues.push({
      key: "GEMINI_API_KEY",
      message: "AI research and the assistant are disabled until an AI key is configured. A free Google Gemini key is enough.",
      where: "Create a free key at aistudio.google.com → Get API key, then add GEMINI_API_KEY in Vercel → Project → Settings → Environment Variables. (Optional paid upgrade: ANTHROPIC_API_KEY for Claude.)",
    });
  if (aiProvider() && !webSearchProvider())
    issues.push({
      key: "TAVILY_API_KEY",
      message: "Designer research needs a web search key. The assistant still works from the archive.",
      where: "Create a free key at app.tavily.com (1,000 free credits a month, no card), then add TAVILY_API_KEY in Vercel → Environment Variables.",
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
  return issues;
}

export class ConfigError extends Error {
  constructor(public issue: ConfigIssue) {
    super(issue.message);
    this.name = "ConfigError";
  }
}
