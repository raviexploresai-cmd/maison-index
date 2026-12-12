"use client";

import { Bookmark, BookmarkCheck, NotebookPen } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const STATUSES = [
  ["to_study", "To study"],
  ["studying", "Currently studying"],
  ["completed", "Completed"],
  ["revisit", "Revisit later"],
] as const;

const CATEGORIES = ["general", "construction", "silhouette", "textiles", "styling", "colour", "techniques", "references"] as const;

export function WorkspaceActions({
  signedIn,
  enabled,
  targetType,
  targetId,
  label,
  initial,
  returnTo,
}: {
  signedIn: boolean;
  enabled: boolean;
  targetType: "designer" | "house" | "collection" | "concept";
  targetId: string;
  label: string;
  initial?: { id: string; status: string | null } | null;
  returnTo: string;
}) {
  const [bm, setBm] = useState(initial ?? null);
  const [busy, setBusy] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState({ body: "", category: "general", kind: "note" });
  const [msg, setMsg] = useState<string | null>(null);

  if (!enabled) return <p className="text-[0.72rem] text-taupe">Workspace available once accounts are configured.</p>;
  if (!signedIn)
    return (
      <Link href={`/login?next=${encodeURIComponent(returnTo)}`} className="btn-ghost py-2">
        <Bookmark className="h-3.5 w-3.5" /> Sign in to save &amp; take notes
      </Link>
    );

  const toggle = async () => {
    setBusy(true);
    setMsg(null);
    try {
      if (bm) {
        const r = await fetch(`/api/workspace/bookmarks?id=${bm.id}`, { method: "DELETE" });
        if (!r.ok) throw new Error((await r.json()).error);
        setBm(null);
      } else {
        const r = await fetch("/api/workspace/bookmarks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetType, targetId, label }) });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setBm({ id: j.bookmark.id, status: j.bookmark.status });
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (status: string) => {
    if (!bm) return;
    setBm({ ...bm, status });
    await fetch("/api/workspace/bookmarks", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: bm.id, status }) });
  };

  const saveNote = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/workspace/notes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ targetType, targetId, kind: note.kind, category: note.category, title: label, body: note.body }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setNote({ body: "", category: "general", kind: "note" });
      setNoteOpen(false);
      setMsg("Saved privately to your workspace.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not save the note.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={toggle} disabled={busy} className={bm ? "btn-primary py-2" : "btn-ghost py-2"} aria-pressed={Boolean(bm)}>
          {bm ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
          {bm ? "Saved" : "Save"}
        </button>
        {bm && (
          <select value={bm.status ?? ""} onChange={(e) => setStatus(e.target.value)} className="border border-stone bg-transparent px-3 py-2 text-[0.7rem] uppercase tracking-[0.14em] text-ink" aria-label="Research status">
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        )}
        <button onClick={() => setNoteOpen((v) => !v)} className="btn-ghost py-2">
          <NotebookPen className="h-3.5 w-3.5" /> Add note
        </button>
      </div>
      {noteOpen && (
        <div className="max-w-xl space-y-3 border border-stone bg-ivory p-4">
          <p className="label">Private note · never published</p>
          <div className="flex flex-wrap gap-3">
            <select value={note.kind} onChange={(e) => setNote({ ...note, kind: e.target.value })} className="border border-stone bg-paper px-2 py-1 text-xs" aria-label="Note type">
              <option value="note">Note</option>
              <option value="observation">Design observation</option>
            </select>
            <select value={note.category} onChange={(e) => setNote({ ...note, category: e.target.value })} className="border border-stone bg-paper px-2 py-1 text-xs capitalize" aria-label="Category">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea value={note.body} onChange={(e) => setNote({ ...note, body: e.target.value })} rows={4} className="w-full border border-stone bg-paper p-3 text-sm focus:border-ink focus:outline-none" placeholder="Construction, silhouette, textiles, references…" />
          <div className="flex gap-3">
            <button onClick={saveNote} disabled={busy || !note.body.trim()} className="btn-primary py-2">
              Save note
            </button>
            <button onClick={() => setNoteOpen(false)} className="btn-quiet">
              Cancel
            </button>
          </div>
        </div>
      )}
      {msg && <p className="text-[0.75rem] text-greige">{msg}</p>}
    </div>
  );
}
