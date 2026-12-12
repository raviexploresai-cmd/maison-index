import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionCard, TenureLine } from "@/components/cards";
import { ProfileView } from "@/components/ProfileView";
import { Container, Monogram, StatusBadge } from "@/components/ui";
import { WorkspaceActions } from "@/components/WorkspaceActions";
import { getUser } from "@/lib/auth";
import { getCatalogue, positionsFor } from "@/lib/data/catalogue";
import { getProfile, latestProfile, profileHistory } from "@/lib/data/store";
import { hasSupabase } from "@/lib/env";
import { fmtDate } from "@/lib/format";
import { curatedSections } from "@/lib/profile/curated";
import { bookmarkFor } from "@/lib/workspace";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/designers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCatalogue();
  const d = cat.designers.find((x) => x.slug === slug);
  return { title: d?.name ?? cat.positions.find((p) => p.designerSlug === slug)?.designerName ?? "Designer" };
}

export default async function DesignerPage({ params, searchParams }: PageProps<"/designers/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const cat = await getCatalogue();
  const d = cat.designers.find((x) => x.slug === slug);

  // People who appear in leadership records but have no profile yet.
  if (!d) {
    const pos = positionsFor(cat, { designer: slug });
    if (!pos.length) notFound();
    const name = pos[0].designerName;
    return (
      <Container className="py-20">
        <p className="label">Leadership record</p>
        <h1 className="display mt-4 text-6xl">{name}</h1>
        <p className="mt-6 max-w-xl text-greige">There is no full profile for {name} yet. The positions below come from the verified leadership register.</p>
        <ul className="mt-10 max-w-2xl divide-y divide-stone/70 border-y border-stone/70">
          {pos.map((p, i) => (
            <li key={i} className="flex flex-wrap items-baseline justify-between gap-3 py-4">
              <span>
                <Link href={`/houses/${p.houseSlug}`} className="font-serif text-xl hover:text-bronze">
                  {cat.houses.find((h) => h.slug === p.houseSlug)?.name}
                </Link>
                <span className="ml-3 text-sm text-greige">{p.role}</span>
              </span>
              <TenureLine start={p.start} end={p.end} />
            </li>
          ))}
        </ul>
        <Link href={`/research?q=${encodeURIComponent(name)}`} className="btn-primary mt-10">
          Research {name} with AI
        </Link>
      </Container>
    );
  }

  const user = await getUser();
  const profileParam = typeof sp.profile === "string" ? sp.profile : null;
  const view = typeof sp.view === "string" ? sp.view : null;
  const requested = profileParam ? await getProfile(profileParam) : null;
  const ai = requested && requested.designerSlug === slug && requested.reviewState !== "rejected" ? requested : await latestProfile(slug);
  const history = ai ? await profileHistory(slug) : [];
  const showAi = ai && view !== "record";
  const curated = curatedSections(d, cat);
  const positions = positionsFor(cat, { designer: slug });
  const current = positions.filter((p) => p.status === "current" || p.status === "announced");
  const collections = cat.collections.filter((c) => c.designerSlugs.includes(slug)).sort((a, b) => b.year - a.year);
  const bookmark = user ? await bookmarkFor("designer", slug) : null;

  return (
    <>
      <section className="border-b border-stone/70">
        <Container className="grid gap-10 py-14 md:grid-cols-12 md:py-20">
          <div className="md:col-span-4">
            {d.portrait?.displayAllowed ? (
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={d.portrait.url} alt={d.name} className="aspect-[3/4] w-full object-cover" />
                <figcaption className="mt-2 text-[0.68rem] text-greige">
                  {[d.portrait.photographer, d.portrait.copyright, d.portrait.licence].filter(Boolean).join(" · ")} ·{" "}
                  <a href={d.portrait.sourceUrl} className="link-underline" target="_blank" rel="noopener noreferrer">
                    {d.portrait.source}
                  </a>
                </figcaption>
              </figure>
            ) : (
              <Monogram name={d.name} dark className="aspect-[3/4] w-full max-w-sm md:max-w-none" />
            )}
          </div>
          <div className="md:col-span-8 md:pl-6">
            <div className="flex flex-wrap items-center gap-3">
              <p className="label">{[d.nationality, d.period].filter(Boolean).join(" · ")}</p>
              <StatusBadge status={d.origin === "ai" ? "ai_researched_draft" : d.verification} />
            </div>
            <h1 className="display rise mt-5 text-6xl md:text-8xl">{d.name}</h1>
            <p className="rise rise-2 mt-6 max-w-2xl text-[1.05rem] leading-relaxed text-charcoal">{d.intro}</p>
            {current.length > 0 && (
              <div className="mt-8 space-y-2">
                <p className="label">Current position{current.length > 1 ? "s" : ""}</p>
                {current.map((p, i) => (
                  <p key={i} className="text-[0.95rem]">
                    <span className="text-ink">{p.role}</span>,{" "}
                    <Link href={`/houses/${p.houseSlug}`} className="link-underline">
                      {cat.houses.find((h) => h.slug === p.houseSlug)?.name}
                    </Link>{" "}
                    <span className="text-greige">
                      · {p.status === "announced" ? `announced ${fmtDate(p.announced)}` : `since ${fmtDate(p.start)}`}
                      {p.firstCollection && ` · first collection: ${p.firstCollection}`}
                    </span>
                  </p>
                ))}
              </div>
            )}
            <div className="mt-10 flex flex-wrap items-start gap-6">
              <WorkspaceActions signedIn={Boolean(user)} enabled={hasSupabase()} targetType="designer" targetId={slug} label={d.name} initial={bookmark} returnTo={`/designers/${slug}`} />
              <Link href={`/compare?d=${slug}`} className="btn-quiet">
                Compare with…
              </Link>
            </div>
          </div>
        </Container>
      </section>

      <Container className="pt-14">
        {/* Profile source switcher */}
        <div className="mb-12 flex flex-col gap-4 border border-stone/70 bg-ivory p-5 md:flex-row md:items-center md:justify-between">
          <div>
            {showAi ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  {ai.reviewState === "approved" ? <StatusBadge status="verified" /> : <StatusBadge status="ai_researched_draft" />}
                  <p className="label">
                    {ai.mode} study · researched {fmtDate(ai.researchedAt.slice(0, 10))} · {ai.sources.length} sources
                  </p>
                </div>
                <p className="mt-2 max-w-2xl text-[0.82rem] text-greige">
                  {ai.reviewState === "approved"
                    ? "Reviewed and approved by an editor. Individual claims keep their own verification status."
                    : "AI-RESEARCHED DRAFT. Generated from the sources listed in section 10 and not yet reviewed by an editor. Check important facts against the sources."}
                </p>
              </>
            ) : (
              <>
                <p className="label">Curated record</p>
                <p className="mt-2 max-w-2xl text-[0.82rem] text-greige">
                  Structured from the verified register. {ai ? "An AI research study is also available." : "Sections without curated data say so. Run an AI study to research the remaining sections with cited sources."}
                </p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {ai && (
              <Link href={showAi ? `/designers/${slug}?view=record` : `/designers/${slug}`} className="btn-ghost py-2">
                {showAi ? "View curated record" : "View AI study"}
              </Link>
            )}
            <Link href={`/research?q=${encodeURIComponent(d.name)}&slug=${slug}&refresh=1`} className="btn-primary py-2">
              {ai ? "Refresh research" : "Run AI study"}
            </Link>
          </div>
        </div>

        {showAi ? (
          <ProfileView sections={ai.sections} sources={ai.sources} contradictions={ai.contradictions} gaps={ai.researchGaps} report={ai.citationReport} />
        ) : (
          <ProfileView sections={curated.sections} sources={curated.sources} />
        )}

        {history.length > 1 && (
          <section className="mt-20 border-t border-stone/70 pt-6">
            <p className="label">Research history</p>
            <ul className="mt-4 space-y-2 text-sm">
              {history.map((h) => (
                <li key={h.id}>
                  <Link href={`/designers/${slug}?profile=${h.id}`} className={`link-underline ${h.id === ai?.id ? "text-ink" : "text-greige"}`}>
                    {fmtDate(h.researchedAt.slice(0, 10))} · {h.mode} · {h.reviewState}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {collections.length > 0 && (
          <section className="mt-24">
            <p className="label mb-8">Collections in the archive</p>
            <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
              {collections.map((c) => (
                <CollectionCard key={c.slug} c={c} cat={cat} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
