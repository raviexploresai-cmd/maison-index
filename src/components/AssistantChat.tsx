"use client";

import { ArrowUp, BookmarkPlus, Globe, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { type AnswerSource, RichAnswer } from "./RichAnswer";

interface Msg {
  role: "user" | "assistant";
  content: string;
  sources?: AnswerSource[];
  usedWeb?: boolean;
  links?: { designers: { slug: string; name: string }[]; houses: { slug: string; name: string }[] };
  saved?: boolean;
  question?: string;
}

const STARTERS = [
  "Who are the current creative directors of Chanel, Dior and Balenciaga, and when were they appointed?",
  "How did Rei Kawakubo and Yohji Yamamoto change Paris fashion in the early 1980s?",
  "What defines Iris van Herpen's approach to textile innovation?",
  "Explain the difference between deconstruction and conceptual fashion, with examples.",
];

export function AssistantChat({ enabled, signedIn, workspace, initial }: { enabled: boolean; signedIn: boolean; workspace: boolean; initial?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState(initial ?? "");
  const [web, setWeb] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [msgs, busy]);

  const ask = async (q: string) => {
    const question = q.trim();
    if (question.length < 3 || busy) return;
    setError(null);
    const history = msgs.map((m) => ({ role: m.role, content: m.content }));
    setMsgs((m) => [...m, { role: "user", content: question }]);
    setInput("");
    setBusy(true);
    try {
      const r = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, history, web }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "The assistant could not answer.");
      setMsgs((m) => [...m, { role: "assistant", content: j.answer, sources: j.sources, usedWeb: j.usedWeb, links: j.archive, question }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The assistant could not answer.");
    } finally {
      setBusy(false);
    }
  };

  const save = async (i: number) => {
    const m = msgs[i];
    const r = await fetch("/api/workspace/notes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ targetType: "assistant", kind: "assistant_answer", title: m.question?.slice(0, 190) ?? "Assistant answer", body: m.content, citations: (m.sources ?? []).map((s) => ({ title: s.title, url: s.url })) }),
    });
    if (r.ok) setMsgs((all) => all.map((x, j) => (j === i ? { ...x, saved: true } : x)));
    else setError((await r.json()).error ?? "Could not save.");
  };

  return (
    <div className="flex min-h-[60vh] flex-col">
      {!enabled && (
        <p className="mb-8 border border-unconfirmed/40 bg-unconfirmed/5 p-4 text-sm">The assistant is not configured on this deployment (missing AI key: GEMINI_API_KEY). The archive remains fully browsable.</p>
      )}
      <div className="flex-1 space-y-10">
        {msgs.length === 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {STARTERS.map((s) => (
              <button key={s} onClick={() => ask(s)} disabled={!enabled} className="border border-stone p-5 text-left font-serif text-xl leading-snug text-ink transition hover:border-ink disabled:opacity-50">
                {s}
              </button>
            ))}
          </div>
        )}
        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-2xl border-l-2 border-ink pl-5">
              <p className="label mb-1">You</p>
              <p className="font-serif text-2xl leading-snug text-ink">{m.content}</p>
            </div>
          ) : (
            <article key={i} className="max-w-3xl">
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <p className="label">Atelier Atlas</p>
                {m.usedWeb && (
                  <span className="flex items-center gap-1 text-[0.68rem] text-greige">
                    <Globe className="h-3 w-3" /> searched the web
                  </span>
                )}
              </div>
              <RichAnswer text={m.content} sources={m.sources ?? []} anchor={`a${i}`} />
              {m.links && (m.links.designers.length > 0 || m.links.houses.length > 0) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {m.links.designers.map((d) => (
                    <Link key={d.slug} href={`/designers/${d.slug}`} className="chip">
                      {d.name}
                    </Link>
                  ))}
                  {m.links.houses.map((h) => (
                    <Link key={h.slug} href={`/houses/${h.slug}`} className="chip">
                      {h.name}
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-4">
                {workspace && signedIn ? (
                  <button onClick={() => save(i)} disabled={m.saved} className="btn-quiet">
                    <BookmarkPlus className="h-3.5 w-3.5" /> {m.saved ? "Saved to your notes" : "Save as research note"}
                  </button>
                ) : workspace ? (
                  <Link href="/login?next=/assistant" className="btn-quiet">
                    Sign in to save answers
                  </Link>
                ) : null}
              </div>
            </article>
          ),
        )}
        {busy && (
          <p className="flex items-center gap-2 text-sm text-greige">
            <Loader2 className="h-4 w-4 animate-spin" /> Consulting the archive{web ? " and searching sources" : ""}…
          </p>
        )}
        {error && <p className="text-sm text-unconfirmed" role="alert">{error}</p>}
        <div ref={end} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="sticky bottom-0 mt-10 border-t border-stone bg-paper/95 py-5 backdrop-blur"
      >
        <div className="flex items-end gap-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
            rows={2}
            maxLength={2000}
            disabled={!enabled}
            placeholder="Ask about a designer, house, collection or technique…"
            className="flex-1 resize-none border-b border-stone bg-transparent py-2 font-serif text-xl focus:border-ink focus:outline-none"
            aria-label="Your question"
          />
          <button type="submit" disabled={!enabled || busy || input.trim().length < 3} className="btn-primary h-12 w-12 p-0" aria-label="Ask">
            <ArrowUp className="h-4 w-4" />
          </button>
        </div>
        <label className="mt-3 flex items-center gap-2 text-[0.72rem] text-greige">
          <input type="checkbox" checked={web} onChange={(e) => setWeb(e.target.checked)} /> Search the web as well as the archive
        </label>
      </form>
    </div>
  );
}
