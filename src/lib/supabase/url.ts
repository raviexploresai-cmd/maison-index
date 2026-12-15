/**
 * Accepts the Supabase project URL in the forms people commonly paste and
 * returns the base URL the client libraries expect (https://<ref>.supabase.co).
 * Handles: trailing slashes, /rest/v1 or /auth/v1 suffixes, missing https://,
 * surrounding quotes/spaces, and a dashboard link (supabase.com/dashboard/project/<ref>).
 */
export function normalizeSupabaseUrl(raw: string | undefined | null): string {
  let u = (raw ?? "").trim().replace(/^["']|["']$/g, "").trim();
  if (!u) return "";
  const dash = u.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dash) return `https://${dash[1].toLowerCase()}.supabase.co`;
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  try {
    const url = new URL(u);
    return `${url.protocol}//${url.host}`;
  } catch {
    return u.replace(/\/+$/, "");
  }
}

