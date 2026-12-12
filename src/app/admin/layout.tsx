import Link from "next/link";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { hasSupabase, hasSupabaseAdmin } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  if (!hasSupabase() || !hasSupabaseAdmin())
    return (
      <Container className="py-20">
        <h1 className="display text-5xl">Admin</h1>
        <p className="mt-6 max-w-xl text-greige">The admin dashboard needs Supabase (URL, publishable key and secret key) to be configured. See docs/SETUP.md.</p>
      </Container>
    );
  const user = await getUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.isAdmin)
    return (
      <Container className="py-20">
        <h1 className="display text-5xl">Admin</h1>
        <p className="mt-6 max-w-xl text-greige">Your account does not have administrator access. Add your email to ADMIN_EMAILS in the environment variables, or set role = &apos;admin&apos; in the users table.</p>
      </Container>
    );
  const links = [
    ["/admin", "Overview"],
    ["/admin/reviews", "Review queue"],
    ["/admin/content", "Content"],
    ["/admin/settings", "Limits & usage"],
  ];
  return (
    <div>
      <div className="border-b border-stone/70 bg-ivory">
        <Container className="flex flex-wrap items-center gap-6 py-4">
          <span className="label text-bronze">Admin</span>
          {links.map(([h, l]) => (
            <Link key={h} href={h} className="text-[0.7rem] uppercase tracking-[0.16em] text-greige hover:text-ink">
              {l}
            </Link>
          ))}
        </Container>
      </div>
      <Container className="py-12">{children}</Container>
    </div>
  );
}
