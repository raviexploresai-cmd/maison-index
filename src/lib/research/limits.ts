import "server-only";
import { countRecentJobs, countUsage, getSetting, monthSpend } from "../data/store";
import { env } from "../env";
import type { ResearchMode } from "../types";

export interface ResearchLimits {
  daily_per_user: number;
  daily_anonymous: number;
  monthly_budget_usd: number;
  academic_requires_login: boolean;
  assistant_daily_per_user?: number;
  assistant_daily_anonymous?: number;
}

export async function getLimits(): Promise<ResearchLimits> {
  return getSetting<ResearchLimits>("research_limits", {
    daily_per_user: env.defaultDailyResearchLimit,
    daily_anonymous: env.anonymousDailyResearchLimit,
    monthly_budget_usd: 50,
    academic_requires_login: true,
    assistant_daily_per_user: 40,
    assistant_daily_anonymous: 5,
  });
}

/** Returns an error message if this request would exceed a limit, else null. */
export async function checkResearchAllowed(opts: { userId?: string | null; isAdmin?: boolean; clientKey: string; mode: ResearchMode }): Promise<string | null> {
  const limits = await getLimits();
  if (opts.isAdmin) return null;
  if (opts.mode === "academic" && limits.academic_requires_login && !opts.userId)
    return "Academic research uses many searches, so it needs a free account. Sign in to run it, or choose Quick or Detailed.";
  const spent = await monthSpend();
  if (limits.monthly_budget_usd > 0 && spent >= limits.monthly_budget_usd)
    return "The monthly AI research budget set by the administrator has been reached. Saved profiles remain available.";
  const used = await countRecentJobs({ userId: opts.userId, clientKey: opts.clientKey }, 24 * 3600_000);
  const cap = opts.userId ? limits.daily_per_user : limits.daily_anonymous;
  if (cap <= 0 && !opts.userId) return "Sign in to run new AI research.";
  if (used >= cap)
    return opts.userId
      ? `You have reached today's limit of ${cap} new research jobs. Saved profiles remain available.`
      : `Anonymous visitors can run ${cap} research jobs per day. Sign in for a higher limit.`;
  return null;
}

/** Daily cap for assistant / comparison questions. */
export async function checkAssistantAllowed(opts: { userId?: string | null; isAdmin?: boolean; clientKey: string }): Promise<string | null> {
  if (opts.isAdmin) return null;
  const limits = await getLimits();
  const spent = await monthSpend();
  if (limits.monthly_budget_usd > 0 && spent >= limits.monthly_budget_usd) return "The monthly AI budget set by the administrator has been reached.";
  const cap = opts.userId ? (limits.assistant_daily_per_user ?? 40) : (limits.assistant_daily_anonymous ?? 5);
  const used = await countUsage("assistant", { userId: opts.userId, clientKey: opts.clientKey }, 24 * 3600_000);
  if (used >= cap) return opts.userId ? `You have reached today's limit of ${cap} assistant questions.` : `Anonymous visitors can ask ${cap} questions per day. Sign in for more.`;
  return null;
}
