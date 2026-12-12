import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewPanel } from "@/components/admin/ReviewPanel";
import { ProfileView } from "@/components/ProfileView";
import { StatusBadge } from "@/components/ui";
import { getProfile } from "@/lib/data/store";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReviewDetail({ params }: PageProps<"/admin/reviews/[id]">) {
  const { id } = await params;
  const p = await getProfile(id);
  if (!p) notFound();
  return (
    <div className="space-y-12">
      <div>
        <Link href="/admin/reviews" className="label hover:text-ink">← Review queue</Link>
        <h1 className="display mt-4 text-6xl">{p.subjectName}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-greige">
          <StatusBadge status="ai_researched_draft" />
          {p.mode} · {fmtDate(p.researchedAt.slice(0, 10))} · {p.model} · state: {p.reviewState} · v{p.version}
          <Link href={`/designers/${p.designerSlug}?profile=${p.id}`} className="link-underline">public view</Link>
        </div>
      </div>
      <ReviewPanel id={p.id} sections={p.sections} />
      <ProfileView sections={p.sections} sources={p.sources} contradictions={p.contradictions} gaps={p.researchGaps} report={p.citationReport} />
    </div>
  );
}
