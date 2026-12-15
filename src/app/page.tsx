import Link from "next/link";
import { CollectionCard, DesignerCard, HouseCard } from "@/components/cards";
import { GlobalSearch } from "@/components/GlobalSearch";
import { Reveal } from "@/components/Reveal";
import { ArrowLink, Container, SectionHeading, StatusBadge } from "@/components/ui";
import { designersForConcept, getCatalogue, positionsFor } from "@/lib/data/catalogue";
import { listProfiles } from "@/lib/data/store";
import { dayIndex, fmtDate, todayISO, yearOf } from "@/lib/format";

export const dynamic = "force-dynamic";

const FEATURED = ["matthieu-blazy", "jonathan-anderson", "miuccia-prada", "demna", "rei-kawakubo", "pieter-mulier", "martine-rose", "iris-van-herpen"];
const LEADERSHIP_HOUSES = ["chanel", "dior", "louis-vuitton", "balenciaga", "gucci", "saint-laurent", "loewe", "celine", "givenchy", "valentino", "versace", "fendi", "alexander-mcqueen", "bottega-veneta", "chloe", "prada"];
const HERITAGE = ["hermes", "louis-vuitton", "burberry", "lanvin", "chanel", "balenciaga"];
const EVOLUTION_HOUSE = "dior";

export default async function Home() {
  const cat = await getCatalogue();
  const featured = FEATURED.map((s) => cat.designers.find((d) => d.slug === s)).filter((d) => d !== undefined);
  const leadership = LEADERSHIP_HOUSES.map((slug) => {
    const house = cat.houses.find((h) => h.slug === slug);
    const current = cat.positions.filter((p) => p.houseSlug === slug && p.status === "current");
    return house ? { house, current } : null;
  }).filter((x) => x !== null);
  const recent = [...cat.collections].filter((c) => c.year >= 2026).sort((a, b) => b.year - a.year).slice(0, 4);
  const day = dayIndex();
  const concept = cat.concepts[day % cat.concepts.length];
  const conceptDesigners = concept ? designersForConcept(cat, concept.slug).slice(0, 5) : [];
  const heritage = HERITAGE.map((s) => cat.houses.find((h) => h.slug === s)).filter((h) => h !== undefined);
  const evolution = positionsFor(cat, { house: EVOLUTION_HOUSE }).filter((p) => p.scope !== "menswear" || p.status === "current");
  const profiles = await listProfiles("approved", 3).catch(() => []);
  const drafts = profiles.length ? [] : await listProfiles("pending", 3).catch(() => []);
  const spotlight = profiles.length ? profiles : drafts;
  const capitals = ["Paris", "Milan", "London", "New York", "Tokyo", "Antwerp"];

  return (
    <>
      {/* HERO */}
      <section className="pleats-dark grain relative isolate overflow-hidden text-ivory">
        <Container className="relative z-10 grid min-h-[82vh] content-end gap-12 pb-16 pt-24 md:pb-24">
          <p className="label rise text-ivory/60">Global luxury fashion intelligence · Design research</p>
          <h1 className="font-serif rise rise-2 max-w-5xl text-[3.4rem] font-light leading-[0.9] tracking-[-0.015em] md:text-[7.5rem]">
            THE MINDS BEHIND <em className="font-light">MODERN</em> LUXURY.
          </h1>
          <div className="rise rise-3 grid gap-10 md:grid-cols-12 md:items-end">
            <p className="max-w-md text-[1.02rem] leading-relaxed text-ivory/75 md:col-span-5">
              Discover the designers, creative philosophies, collections and craftsmanship shaping the global language of fashion.
            </p>
            <div className="flex flex-wrap gap-3 md:col-span-7 md:justify-end">
              <Link href="/designers" className="btn border border-ivory bg-ivory text-ink hover:bg-transparent hover:text-ivory">
                Explore designers
              </Link>
              <Link href="/research" className="btn border border-ivory/60 text-ivory hover:bg-ivory hover:text-ink">
                Start AI research
              </Link>
            </div>
          </div>
          <div className="max-w-3xl">
            <GlobalSearch variant="hero" />
          </div>
        </Container>
      </section>

      <Container className="space-y-28 pt-24">
        {/* A — FEATURED DESIGNERS */}
        <Reveal>
        <section>
          <SectionHeading index="A" kicker="Featured designers" title="Authors of the current moment" action={<ArrowLink href="/designers">All designers</ArrowLink>}>
            Creative directors and independent designers whose work is defining collections this season and the decade.
          </SectionHeading>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
            {featured.map((d, i) => (
              <DesignerCard key={d.slug} d={d} cat={cat} dark={i % 3 === 1} />
            ))}
          </div>
        </section>
        </Reveal>

        {/* B — CURRENT CREATIVE LEADERSHIP */}
        <Reveal>
        <section>
          <SectionHeading index="B" kicker="Current creative leadership" title="Who leads each house now" action={<ArrowLink href="/timelines">Creative timelines</ArrowLink>}>
            Verified against official announcements and press coverage. Status as of {fmtDate(todayISO())}; dates of appointment and first collection are kept separate.
          </SectionHeading>
          <div className="grid border-l border-t border-stone/70 sm:grid-cols-2 lg:grid-cols-4">
            {leadership.map(({ house, current }) => (
              <Link key={house.slug} href={`/houses/${house.slug}`} className="group border-b border-r border-stone/70 p-6 transition hover:bg-ivory">
                <p className="label">{house.name}</p>
                {current.length ? (
                  current.map((p, i) => (
                    <div key={i} className="mt-4">
                      <p className="font-serif text-2xl leading-tight text-ink group-hover:text-bronze">{p.designerName}</p>
                      <p className="mt-1 text-[0.75rem] text-greige">
                        {p.role} · since {fmtDate(p.start)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="mt-4 text-[0.85rem] leading-relaxed text-unconfirmed">{house.leadershipNote ?? "No current creative director on record."}</p>
                )}
              </Link>
            ))}
          </div>
        </section>
        </Reveal>

        {/* C — RECENT RUNWAY COLLECTIONS */}
        <Reveal>
        <section>
          <SectionHeading index="C" kicker="Recent runway collections" title="The latest shows, documented" action={<ArrowLink href="/runway">Runway archive</ArrowLink>}>
            Summaries record what coverage reported. Imagery appears only where a display licence has been added.
          </SectionHeading>
          <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
            {recent.map((c) => (
              <CollectionCard key={c.slug} c={c} cat={cat} />
            ))}
          </div>
        </section>
        </Reveal>

        {/* D — DESIGN LANGUAGE SPOTLIGHT */}
        {concept && (
          <section className="-mx-5 bg-ivory px-5 py-20 md:-mx-10 md:px-10">
            <div className="grid gap-12 md:grid-cols-12">
              <div className="md:col-span-5">
                <p className="label">D · Design language spotlight</p>
                <h2 className="display mt-6 text-6xl md:text-8xl">{concept.name}</h2>
                <p className="mt-6 max-w-md text-[0.97rem] leading-relaxed text-charcoal">{concept.definition}</p>
                <div className="mt-8">
                  <ArrowLink href={`/design-language/${concept.slug}`}>Study {concept.name.toLowerCase()}</ArrowLink>
                </div>
              </div>
              <div className="md:col-span-6 md:col-start-7">
                <p className="label mb-4">Designers associated · analytical interpretation</p>
                <ul className="divide-y divide-stone/70 border-y border-stone/70">
                  {conceptDesigners.map(({ designer, link }) => (
                    <li key={designer.slug} className="py-4">
                      <Link href={`/designers/${designer.slug}`} className="font-serif text-2xl text-ink hover:text-bronze">
                        {designer.name}
                      </Link>
                      <p className="mt-1 text-[0.85rem] leading-relaxed text-greige">{link.reason}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* E — DESIGNER DISCOVERY */}
        <Reveal>
        <section>
          <SectionHeading index="E" kicker="Designer discovery" title="Find designers by city, idea or era" action={<ArrowLink href="/designers">Open filters</ArrowLink>} />
          <div className="grid gap-10 md:grid-cols-3">
            <div>
              <p className="label mb-4">Fashion capital</p>
              <div className="flex flex-wrap gap-2">
                {capitals.map((c) => (
                  <Link key={c} href={`/designers?capital=${encodeURIComponent(c)}`} className="chip">
                    {c} <span className="text-taupe">{cat.designers.filter((d) => d.capitals.includes(c)).length}</span>
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <p className="label mb-4">Design philosophy</p>
              <div className="flex flex-wrap gap-2">
                {cat.concepts.slice(0, 9).map((c) => (
                  <Link key={c.slug} href={`/designers?philosophy=${c.slug}`} className="chip">
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <p className="label mb-4">Career stage &amp; period</p>
              <div className="flex flex-wrap gap-2">
                {[
                  ["established", "Established"],
                  ["independent", "Independent"],
                  ["emerging", "Emerging"],
                  ["historical", "Historical"],
                ].map(([v, l]) => (
                  <Link key={v} href={`/designers?stage=${v}`} className="chip">
                    {l}
                  </Link>
                ))}
                {["1940s", "1960s", "1980s", "1990s", "2000s", "2010s", "2020s"].map((p) => (
                  <Link key={p} href={`/designers?period=${p}`} className="chip">
                    {p}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
        </Reveal>

        {/* F — FASHION HOUSE HERITAGE */}
        <Reveal>
        <section>
          <SectionHeading index="F" kicker="Fashion house heritage" title="Houses older than the industry around them" action={<ArrowLink href="/houses">All houses</ArrowLink>} />
          <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {heritage.map((h) => (
              <HouseCard key={h.slug} h={h} cat={cat} />
            ))}
          </div>
        </section>
        </Reveal>

        {/* G — CREATIVE EVOLUTION */}
        <Reveal>
        <section>
          <SectionHeading index="G" kicker="Creative evolution" title="One house, many authors: Dior" action={<ArrowLink href={`/timelines?houses=${EVOLUTION_HOUSE}`}>Explore timeline</ArrowLink>}>
            Each name below changed the silhouette of the house. Hover a tenure to see the dates.
          </SectionHeading>
          <EvolutionStrip
            items={evolution.map((p) => ({ name: p.designerName, slug: p.designerSlug, start: yearOf(p.start) ?? 0, end: yearOf(p.end) ?? new Date().getFullYear(), current: p.status === "current", role: p.role, curated: cat.designers.some((d) => d.slug === p.designerSlug) }))}
          />
        </section>
        </Reveal>

        {/* H — RESEARCH SPOTLIGHT */}
        <Reveal>
        <section>
          <SectionHeading index="H" kicker="Research spotlight" title="From the research library" action={<ArrowLink href="/library">Research library</ArrowLink>}>
            Ten-section designer studies with sources, verification and contradictions recorded.
          </SectionHeading>
          {spotlight.length ? (
            <div className="grid gap-8 md:grid-cols-3">
              {spotlight.map((p) => (
                <Link key={p.id} href={`/designers/${p.designerSlug}?profile=${p.id}`} className="group border-t border-ink pt-5">
                  <div className="flex items-center justify-between">
                    <p className="label">{p.mode} study · {fmtDate(p.researchedAt.slice(0, 10))}</p>
                    {p.reviewState !== "approved" && <StatusBadge status="ai_researched_draft" />}
                  </div>
                  <h3 className="mt-4 font-serif text-3xl text-ink group-hover:text-bronze">{p.subjectName}</h3>
                  <p className="mt-3 line-clamp-3 text-[0.85rem] leading-relaxed text-greige">{p.sections[1]?.summary ?? p.sections[0]?.summary}</p>
                  <p className="mt-3 text-[0.72rem] text-taupe">{p.sources.length} sources</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid gap-8 md:grid-cols-3">
              {[
                { q: "How did Phoebe Philo’s Céline change the language of minimalism?", href: "/assistant?q=" + encodeURIComponent("How did Phoebe Philo's Céline change the language of minimalism?") },
                { q: "Compare Rei Kawakubo and Martin Margiela on deconstruction", href: "/compare?d=rei-kawakubo,martin-margiela" },
                { q: "Who has led Balenciaga since Cristóbal Balenciaga?", href: "/houses/balenciaga" },
              ].map((x) => (
                <Link key={x.q} href={x.href} className="group border-t border-ink pt-5">
                  <p className="label">Research question</p>
                  <p className="mt-4 font-serif text-2xl leading-snug text-ink group-hover:text-bronze">{x.q}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
        </Reveal>

        {/* I — START YOUR RESEARCH */}
        <Reveal>
        <section className="-mx-5 bg-ink px-5 py-24 text-ivory md:-mx-10 md:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="label text-ivory/50">I · Start your research</p>
            <h2 className="font-serif mt-6 text-5xl font-light leading-[0.95] md:text-7xl">Any designer. Any era. Sourced.</h2>
            <p className="mx-auto mt-6 max-w-xl text-[0.97rem] leading-relaxed text-ivory/65">
              If a designer is not yet in the archive, ATELIER ATLAS researches them across official, press, museum and academic sources, then builds a ten-section study with every claim cited.
            </p>
            <div className="mt-10 text-left">
              <GlobalSearch variant="hero" />
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/research" className="btn border border-ivory bg-ivory text-ink hover:bg-transparent hover:text-ivory">
                Open AI designer search
              </Link>
              <Link href="/assistant" className="btn border border-ivory/50 text-ivory hover:bg-ivory hover:text-ink">
                Ask the assistant
              </Link>
            </div>
          </div>
        </section>
        </Reveal>
      </Container>
    </>
  );
}

function EvolutionStrip({ items }: { items: { name: string; slug: string; start: number; end: number; current: boolean; role: string; curated: boolean }[] }) {
  const valid = items.filter((i) => i.start);
  if (!valid.length) return null;
  const min = Math.min(...valid.map((i) => i.start));
  const max = new Date().getFullYear();
  const span = Math.max(1, max - min);
  return (
    <div>
      <div className="relative h-auto space-y-2">
        {valid.map((i, idx) => (
          <div key={idx} className="group relative grid grid-cols-[9rem_1fr] items-center gap-4 md:grid-cols-[13rem_1fr]">
            <Link href={i.curated ? `/designers/${i.slug}` : `/research?q=${encodeURIComponent(i.name)}`} className="truncate font-serif text-lg text-ink hover:text-bronze md:text-xl">
              {i.name}
            </Link>
            <div className="relative h-7 bg-bone/60">
              <div
                className={`absolute top-0 h-full ${i.current ? "bg-bronze" : "bg-ink"} transition group-hover:opacity-80`}
                style={{ left: `${((i.start - min) / span) * 100}%`, width: `${Math.max(0.8, ((i.end - i.start) / span) * 100)}%` }}
                title={`${i.role}: ${i.start}–${i.current ? "present" : i.end}`}
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[0.68rem] text-greige opacity-0 transition group-hover:opacity-100">
                {i.start}–{i.current ? "present" : i.end}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-[9rem_1fr] gap-4 md:grid-cols-[13rem_1fr]">
        <span />
        <div className="flex justify-between text-[0.68rem] text-taupe">
          <span>{min}</span>
          <span>{Math.round(min + span / 2)}</span>
          <span>{max}</span>
        </div>
      </div>
    </div>
  );
}
