"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ResearchSection, VerificationStatus } from "@/lib/types";

const VER: VerificationStatus[] = ["verified", "partially_verified", "unconfirmed", "analytical_interpretation"];

export function ReviewPanel({ id, sections }: { id: string; sections: ResearchSection[] }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [edits, setEdits] = useState<Record<string, { summary?: string; claimStatuses?: VerificationStatus[]; itemStatuses?: VerificationStatus[] }>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const send = async (action: string) => {
    setMsg(null);
    const r = await fetch(`/api/admin/profiles/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action, note: note || undefined, sections: Object.entries(edits).map(([key, v]) => ({ key, ...v })) }),
    });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error ?? "Failed");
    setMsg(`Saved: ${action}`);
    setEdits({});
    router.refresh();
  };

  return (
    <div className="space-y-5 border border-ink p-6">
      <p className="label">Editorial review</p>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Review note (reasons, corrections made)…" className="w-full border border-stone bg-transparent p-3 text-sm" />
      <div className="flex flex-wrap gap-3">
        <button onClick={() => send("approve")} className="btn-primary py-2">Approve</button>
        <button onClick={() => send("reject")} className="btn-ghost py-2">Reject</button>
        <button onClick={() => send("archive")} className="btn-ghost py-2">Archive</button>
        <button onClick={() => send("pending")} className="btn-quiet">Return to pending</button>
        <button onClick={() => setOpen((v) => !v)} className="btn-quiet">{open ? "Hide corrections" : "Correct content / verification"}</button>
      </div>
      {open && (
        <div className="space-y-8 border-t border-stone pt-5">
          {sections.filter((s) => s.key !== "references").map((s) => (
            <div key={s.key} className="space-y-3">
              <p className="font-serif text-xl">{s.title}</p>
              <textarea
                defaultValue={s.summary}
                onChange={(e) => setEdits((all) => ({ ...all, [s.key]: { ...all[s.key], summary: e.target.value } }))}
                rows={4}
                className="w-full border border-stone bg-transparent p-3 text-sm"
              />
              {s.claims.map((c, i) => (
                <div key={i} className="flex items-start gap-3 text-sm">
                  <select
                    defaultValue={c.status}
                    onChange={(e) =>
                      setEdits((all) => {
                        const cs = [...(all[s.key]?.claimStatuses ?? s.claims.map((x) => x.status))];
                        cs[i] = e.target.value as VerificationStatus;
                        return { ...all, [s.key]: { ...all[s.key], claimStatuses: cs } };
                      })
                    }
                    className="border border-stone bg-transparent px-2 py-1 text-xs"
                  >
                    {VER.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
                  </select>
                  <span>{c.text}</span>
                </div>
              ))}
              {(s.items ?? []).map((it, i) => (
                <div key={`i${i}`} className="flex items-start gap-3 text-sm">
                  <select
                    defaultValue={it.status}
                    onChange={(e) =>
                      setEdits((all) => {
                        const st = [...(all[s.key]?.itemStatuses ?? (s.items ?? []).map((x) => x.status))];
                        st[i] = e.target.value as VerificationStatus;
                        return { ...all, [s.key]: { ...all[s.key], itemStatuses: st } };
                      })
                    }
                    className="border border-stone bg-transparent px-2 py-1 text-xs"
                  >
                    {VER.map((v) => <option key={v} value={v}>{v.replace(/_/g, " ")}</option>)}
                  </select>
                  <span><strong>{it.heading}</strong> {it.body.slice(0, 160)}</span>
                </div>
              ))}
            </div>
          ))}
          <button onClick={() => send("correct")} className="btn-primary py-2" disabled={!Object.keys(edits).length}>Save corrections</button>
        </div>
      )}
      {msg && <p className="text-sm text-greige">{msg}</p>}
    </div>
  );
}
