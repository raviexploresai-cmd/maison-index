import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { Container } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { env, hasSupabase } from "@/lib/env";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const nextRaw = typeof sp.next === "string" ? sp.next : "/workspace";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/workspace";
  if (await getUser()) redirect(next);
  return (
    <Container className="grid gap-16 py-20 md:grid-cols-2">
      <div>
        <p className="label">Your account</p>
        <h1 className="display mt-5 text-6xl md:text-7xl">A private <em>research desk</em></h1>
        <p className="mt-6 max-w-md text-greige">Save designers and houses, write private notes and design observations, organise reading lists, track what you are studying and run deeper Academic studies. Your notes are visible only to you.</p>
      </div>
      <div className="max-w-md">
        {sp.error && <p className="mb-6 text-sm text-unconfirmed">That sign-in link has expired or was already used. Request a new one.</p>}
        {hasSupabase() ? (
          <LoginForm next={next} siteUrl={env.siteUrl} />
        ) : (
          <p className="border border-stone bg-ivory p-6 text-sm">Accounts are not configured on this deployment yet. An administrator needs to connect a Supabase project (see the setup guide). Browsing and research remain available.</p>
        )}
      </div>
    </Container>
  );
}
