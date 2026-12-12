import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env, hasSupabase, hasSupabaseAdmin } from "../env";

/** Supabase client bound to the signed-in user's cookies (RLS applies). */
export async function supabaseUser() {
  if (!hasSupabase()) return null;
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are refreshed by the proxy instead.
        }
      },
    },
  });
}

/** Service client for trusted server work (bypasses RLS). Never import in client code. */
export function supabaseService() {
  if (!hasSupabaseAdmin()) return null;
  return createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Public, anonymous read client (RLS applies). */
export function supabasePublic() {
  if (!hasSupabase()) return null;
  return createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
