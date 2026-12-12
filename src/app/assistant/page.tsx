import type { Metadata } from "next";
import { AssistantChat } from "@/components/AssistantChat";
import { Container, PageHeader } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { hasClaude, hasSupabase } from "@/lib/env";

export const metadata: Metadata = { title: "AI fashion assistant" };
export const dynamic = "force-dynamic";

export default async function Assistant({ searchParams }: PageProps<"/assistant">) {
  const sp = await searchParams;
  const user = await getUser();
  return (
    <>
      <PageHeader kicker="AI fashion assistant" title={<>Ask the <em>archive</em></>}>
        Questions are answered from the MAISON INDEX archive first, then from live sources. Facts are cited; interpretation is labelled. Save useful answers to your private research notes.
      </PageHeader>
      <Container className="max-w-4xl">
        <AssistantChat enabled={hasClaude()} signedIn={Boolean(user)} workspace={hasSupabase()} initial={typeof sp.q === "string" ? sp.q : undefined} />
      </Container>
    </>
  );
}
