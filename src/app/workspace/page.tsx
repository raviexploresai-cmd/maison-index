import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Container, PageHeader } from "@/components/ui";
import { type WBookmark, type WList, type WNote, WorkspaceBoard } from "@/components/WorkspaceBoard";
import { getUser } from "@/lib/auth";
import { getCatalogue } from "@/lib/data/catalogue";
import { hasSupabase } from "@/lib/env";
import { supabaseUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My workspace" };
export const dynamic = "force-dynamic";

export default async function Workspace() {
  if (!hasSupabase())
    return (
      <>
        <PageHeader kicker="My workspace" title={<>Your private <em>research desk</em></>} />
        <Container>
          <p className="max-w-xl border border-stone bg-ivory p-6 text-sm">The workspace needs accounts, which are not configured on this deployment yet. Once a Supabase project is connected you can save designers, keep private notes and observations, build lists and track your research status.</p>
        </Container>
      </>
    );
  const user = await getUser();
  if (!user) redirect("/login?next=/workspace");
  const db = (await supabaseUser())!;
  const [b, n, l] = await Promise.all([
    db.from("bookmarks").select("*").order("created_at", { ascending: false }),
    db.from("research_notes").select("*").order("updated_at", { ascending: false }).limit(500),
    db.from("research_lists").select("*, research_list_items(*)").order("created_at", { ascending: false }),
  ]);
  const cat = await getCatalogue();
  const names: Record<string, string> = {};
  cat.designers.forEach((d) => (names[`designer:${d.slug}`] = d.name));
  cat.houses.forEach((h) => (names[`house:${h.slug}`] = h.name));
  cat.collections.forEach((c) => (names[`collection:${c.slug}`] = c.title));
  cat.concepts.forEach((c) => (names[`concept:${c.slug}`] = c.name));
  return (
    <>
      <PageHeader kicker="My workspace" title={<>Your private <em>research desk</em></>}>
        Signed in as {user.email}. Everything here is visible only to you.
      </PageHeader>
      <Container>
        <WorkspaceBoard bookmarks={(b.data ?? []) as WBookmark[]} notes={(n.data ?? []) as WNote[]} lists={(l.data ?? []) as WList[]} names={names} />
        <div className="mt-20 flex gap-6 border-t border-stone/70 pt-6">
          <Link href="/research" className="btn-quiet">Run a new study</Link>
          <form action="/auth/signout" method="post">
            <button className="btn-quiet">Sign out</button>
          </form>
        </div>
      </Container>
    </>
  );
}
