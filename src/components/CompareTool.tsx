"use client";

import { Loader2, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { type AnswerSource, RichAnswer } from "./RichAnswer";

export function ComparePicker({ all, selected }: { all: { slug: string; name: string }[]; selected: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const set = (next: string[]) => router.push(`/compare?d=${next.join(",")}`, { scroll: false });
  const matches = q.trim().length > 1 ? all.filter((d) => !selected.includes(d.slug) && d.name.toLowerCase().includes(q.toLowerCase())).slice(0, 8) : [];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {selected.map((s) => (
          <button key={s} onClick={() => set(selected.filter((x) => x !== s))} className="chip chip-active">
            {all.find((d) => d.slug === s)?.name ?? s} <X className="h-3 w-3" />
          </button>
        ))}
      </div>
      {selected.length < 4 && (
        <div className="relative max-w-md">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Add a designer to compare…" className="field" aria-label="Add a designer" />
          {matches.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full border border-stone bg-paper shadow-lg">
              {matches.map((d) => (
                <li key={d.slug}>
                  <button
                    onClick={() => {
                      setQ("");
                      set([...selected, d.slug]);
                    }}
                    className="block w-full px-4 py-2 text-left font-serif text-lg hover:bg-ivory"
                  >
                    {d.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function CompareAnalysis({ designers, enabled }: { designers: string[]; enabled: boolean }) {
  const [state, setState] = useState<{ loading: boolean; text?: string; sources?: AnswerSource[]; error?: string }>({ loading: false });
  const run = async () => {
    setState({ loading: true });
    try {
      const r = await fetch("/api/compare", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ designers }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setState({ loading: false, text: j.analysis, sources: j.sources });
    } catch (e) {
      setState({ loading: false, error: e instanceof Error ? e.message : "Comparison failed." });
    }
  };
  return (
    <div>
      {!state.text && (
        <button onClick={run} disabled={!enabled || state.loading || designers.length < 2} className="btn-primary">
          {state.loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {state.loading ? "Analysing (about a minute)…" : "Generate comparative analysis"}
        </button>
      )}
      {!enabled && <p className="mt-3 text-sm text-greige">AI analysis needs an AI key (a free GEMINI_API_KEY) on this deployment. The side-by-side record above works without it.</p>}
      {state.error && <p className="mt-4 text-sm text-unconfirmed">{state.error}</p>}
      {state.text && <RichAnswer text={state.text} sources={state.sources ?? []} anchor="cmp" />}
    </div>
  );
}
