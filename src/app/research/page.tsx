import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { ResearchConsole } from "@/components/ResearchConsole";
import { getUser } from "@/lib/auth";
import { canResearch } from "@/lib/env";
import { MODE_GUIDE } from "@/lib/research/schema";

export const metadata: Metadata = { title: "AI designer search" };
export const dynamic = "force-dynamic";

export default async function ResearchPage({ searchParams }: PageProps<"/research">) {
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const user = await getUser();
  const modes = (["quick", "detailed", "academic"] as const).map((k) => ({ key: k, label: MODE_GUIDE[k].label, blurb: MODE_GUIDE[k].blurb, briefs: MODE_GUIDE[k].briefs.length }));
  return (
    <>
      <PageHeader kicker="AI designer search" title={<>Research <em>any</em> designer</>}>
        Saved profiles open instantly. For anyone not yet in the archive, the research engine identifies the right person, searches multiple reliable sources, cross-checks facts, records contradictions and builds the ten-section profile with every source attached.
      </PageHeader>
      <Container className="max-w-5xl">
        <ResearchConsole modes={modes} initialQuery={s("q") ?? ""} initialSlug={s("slug")} refresh={s("refresh") === "1"} initialJobId={s("job")} aiConfigured={canResearch()} signedIn={Boolean(user)} />
        <section className="mt-20 grid gap-8 border-t border-stone/70 pt-8 text-[0.85rem] leading-relaxed text-greige md:grid-cols-3">
          <div>
            <p className="label mb-2">Sources, in priority order</p>
            Official house and designer sites, museum archives, academic and fashion-school publications, interviews, reputable fashion publications and runway reviews. Encyclopaedias are used only as secondary references.
          </div>
          <div>
            <p className="label mb-2">Verification</p>
            Each claim is marked Verified, Partially verified, Unconfirmed or Analytical interpretation. Citations are checked against the sources actually retrieved; anything else is removed and the claim downgraded.
          </div>
          <div>
            <p className="label mb-2">Respectful research</p>
            No paywalls or log-ins are bypassed. Pages are read only through the search provider, within its terms and rate limits. Photographs are never generated.
          </div>
        </section>
      </Container>
    </>
  );
}
