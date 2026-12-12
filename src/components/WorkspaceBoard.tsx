"use client";

import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export interface WBookmark { id: string; target_type: string; target_id: string; label: string | null; status: string | null; created_at: string }
export interface WNote { id: string; target_type: string | null; target_id: string | null; kind: string; category: string | null; title: string | null; body: string; citations: { title: string; url: string }[] | null; updated_at: string }
export interface WList { id: string; name: string; description: string | null; research_list_items: { id: string; target_type: string; target_id: string }[] }

const STATUS = [
  ["to_study", "To study"],
  ["studying", "Currently studying"],
  ["completed", "Completed"],
  ["revisit", "Revisit later"],
] as const;
const href = (type: string | null, id: string | null) =>
  !id ? null : type === "designer" ? `/designers/${id}` : type === "house" ? `/houses/${id}` : type === "collection" ? `/runway/${id}` : type === "concept" ? `/design-language/${id}` : null;

async function call(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Request failed");
  return j;
}

export function WorkspaceBoard({ bookmarks: b0, notes: n0, lists: l0, names }: { bookmarks: WBookmark[]; notes: WNote[]; lists: WList[]; names: Record<string, string> }) {
  const [tab, setTab] = useState<"saved" | "notes" | "lists">("saved");
  const [bookmarks, setBookmarks] = useState(b0);
  const [notes, setNotes] = useState(n0);
  const [lists, setLists] = useState(l0);
  const [err, setErr] = useState<string | null>(null);
  const [draft, setDraft] = useState({ title: "", body: "", kind: "note", category: "general" });
  const [listName, setListName] = useState("");
  const [noteFilter, setNoteFilter] = useState("all");
  const label = (type: string | null, id: string | null, fallback?: string | null) => fallback || (id ? names[`${type}:${id}`] ?? id : "General");
  const run = async (fn: () => Promise<void>) => {
    setErr(null);
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    }
  };
  const shownNotes = useMemo(() => notes.filter((n) => noteFilter === "all" || n.kind === noteFilter), [notes, noteFilter]);

  return (
    <div>
      <div className="mb-10 flex flex-wrap gap-3 border-b border-stone/70 pb-4">
        {([
          ["saved", `Saved (${bookmarks.length})`],
          ["notes", `Notes & observations (${notes.length})`],
          ["lists", `Lists (${lists.length})`],
        ] as const).map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)} className={`chip ${tab === t ? "chip-active" : ""}`}>{l}</button>
        ))}
      </div>
      {err && <p className="mb-6 text-sm text-unconfirmed">{err}</p>}

      {tab === "saved" && (
        <div className="grid gap-10 lg:grid-cols-4">
          {STATUS.map(([s, l]) => {
            const items = bookmarks.filter((b) => (b.status ?? "to_study") === s);
            return (
              <section key={s}>
                <p className="label mb-4">{l} · {items.length}</p>
                <ul className="space-y-3">
                  {items.map((b) => (
                    <li key={b.id} className="border border-stone/80 p-4">
                      <p className="text-[0.62rem] uppercase tracking-[0.16em] text-taupe">{b.target_type}</p>
                      {href(b.target_type, b.target_id) ? (
                        <Link href={href(b.target_type, b.target_id)!} className="font-serif text-xl text-ink hover:text-bronze">{label(b.target_type, b.target_id, b.label)}</Link>
                      ) : (
                        <p className="font-serif text-xl">{label(b.target_type, b.target_id, b.label)}</p>
                      )}
                      <div className="mt-3 flex items-center gap-2">
                        <select
                          value={b.status ?? "to_study"}
                          onChange={(e) => run(async () => {
                            await call("/api/workspace/bookmarks", "PATCH", { id: b.id, status: e.target.value });
                            setBookmarks((all) => all.map((x) => (x.id === b.id ? { ...x, status: e.target.value } : x)));
                          })}
                          className="flex-1 border border-stone bg-transparent px-2 py-1 text-xs"
                          aria-label="Research status"
                        >
                          {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                        </select>
                        {lists.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              const listId = e.target.value;
                              if (!listId) return;
                              run(async () => {
                                await call("/api/workspace/lists/items", "POST", { listId, targetType: b.target_type, targetId: b.target_id });
                                setLists((all) => all.map((x) => (x.id === listId ? { ...x, research_list_items: [...x.research_list_items, { id: crypto.randomUUID(), target_type: b.target_type, target_id: b.target_id }] } : x)));
                              });
                              e.target.value = "";
                            }}
                            className="w-24 border border-stone bg-transparent px-2 py-1 text-xs"
                            aria-label="Add to list"
                          >
                            <option value="">+ List</option>
                            {lists.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                          </select>
                        )}
                        <button
                          onClick={() => run(async () => {
                            await call(`/api/workspace/bookmarks?id=${b.id}`, "DELETE");
                            setBookmarks((all) => all.filter((x) => x.id !== b.id));
                          })}
                          className="text-taupe hover:text-unconfirmed"
                          aria-label="Remove"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                  {!items.length && <li className="text-sm text-taupe">Nothing here yet.</li>}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {tab === "notes" && (
        <div className="grid gap-12 lg:grid-cols-12">
          <form
            className="space-y-4 lg:col-span-4"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const j = await call("/api/workspace/notes", "POST", { targetType: "general", kind: draft.kind, category: draft.category, title: draft.title || null, body: draft.body });
                setNotes((all) => [j.note, ...all]);
                setDraft({ title: "", body: "", kind: "note", category: "general" });
              });
            }}
          >
            <p className="label">New private note</p>
            <input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Title" className="field" maxLength={200} />
            <div className="flex gap-3">
              <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })} className="border border-stone bg-transparent px-2 py-1 text-xs" aria-label="Type">
                <option value="note">Note</option>
                <option value="observation">Design observation</option>
              </select>
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className="border border-stone bg-transparent px-2 py-1 text-xs capitalize" aria-label="Category">
                {["general", "construction", "silhouette", "textiles", "styling", "colour", "techniques", "references"].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <textarea value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} rows={6} required className="w-full border border-stone bg-transparent p-3 text-sm focus:border-ink focus:outline-none" placeholder="Write your observation…" />
            <button className="btn-primary" disabled={!draft.body.trim()}>Save note</button>
          </form>
          <div className="lg:col-span-8">
            <div className="mb-5 flex gap-2">
              {[["all", "All"], ["note", "Notes"], ["observation", "Observations"], ["assistant_answer", "Saved answers"]].map(([v, l]) => (
                <button key={v} onClick={() => setNoteFilter(v)} className={`chip ${noteFilter === v ? "chip-active" : ""}`}>{l}</button>
              ))}
            </div>
            <ul className="space-y-5">
              {shownNotes.map((n) => (
                <NoteCard key={n.id} n={n} about={label(n.target_type, n.target_id)} link={href(n.target_type, n.target_id)}
                  onSave={(patch) => run(async () => {
                    await call("/api/workspace/notes", "PATCH", { id: n.id, ...patch });
                    setNotes((all) => all.map((x) => (x.id === n.id ? { ...x, ...patch } : x)));
                  })}
                  onDelete={() => run(async () => {
                    await call(`/api/workspace/notes?id=${n.id}`, "DELETE");
                    setNotes((all) => all.filter((x) => x.id !== n.id));
                  })}
                />
              ))}
              {!shownNotes.length && <li className="text-sm text-taupe">No notes yet. Add notes from any designer, house or collection page, or save an assistant answer.</li>}
            </ul>
          </div>
        </div>
      )}

      {tab === "lists" && (
        <div className="space-y-10">
          <form
            className="flex max-w-lg items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const j = await call("/api/workspace/lists", "POST", { name: listName });
                setLists((all) => [{ ...j.list, research_list_items: [] }, ...all]);
                setListName("");
              });
            }}
          >
            <label className="flex-1"><span className="label">New list</span><input value={listName} onChange={(e) => setListName(e.target.value)} className="field" placeholder="e.g. Belgian designers, Thesis references" maxLength={120} /></label>
            <button className="btn-ghost py-2" disabled={!listName.trim()}>Create</button>
          </form>
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {lists.map((l) => (
              <section key={l.id} className="border-t border-ink pt-4">
                <div className="flex items-start justify-between">
                  <h3 className="font-serif text-2xl">{l.name}</h3>
                  <button onClick={() => run(async () => { await call(`/api/workspace/lists?id=${l.id}`, "DELETE"); setLists((all) => all.filter((x) => x.id !== l.id)); })} className="text-taupe hover:text-unconfirmed" aria-label="Delete list"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {l.research_list_items.map((it) => (
                    <li key={it.id} className="flex justify-between gap-3">
                      {href(it.target_type, it.target_id) ? <Link href={href(it.target_type, it.target_id)!} className="link-underline">{label(it.target_type, it.target_id)}</Link> : <span>{label(it.target_type, it.target_id)}</span>}
                      <button onClick={() => run(async () => { await call(`/api/workspace/lists/items?id=${it.id}`, "DELETE"); setLists((all) => all.map((x) => (x.id === l.id ? { ...x, research_list_items: x.research_list_items.filter((y) => y.id !== it.id) } : x))); })} className="text-taupe hover:text-unconfirmed" aria-label="Remove from list">×</button>
                    </li>
                  ))}
                  {!l.research_list_items.length && <li className="text-taupe">Add saved items from the Saved tab.</li>}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NoteCard({ n, about, link, onSave, onDelete }: { n: WNote; about: string; link: string | null; onSave: (p: { title: string | null; body: string }) => void; onDelete: () => void }) {
  const [edit, setEdit] = useState(false);
  const [t, setT] = useState(n.title ?? "");
  const [b, setB] = useState(n.body);
  return (
    <li className="border border-stone/80 p-5">
      <div className="flex flex-wrap items-center gap-3 text-[0.65rem] uppercase tracking-[0.16em] text-taupe">
        <span>{n.kind === "assistant_answer" ? "Saved answer" : n.kind}</span>
        {n.category && <span>· {n.category}</span>}
        <span>· {link ? <Link href={link} className="link-underline">{about}</Link> : about}</span>
        <span className="ml-auto">{n.updated_at.slice(0, 10)}</span>
      </div>
      {edit ? (
        <div className="mt-3 space-y-3">
          <input value={t} onChange={(e) => setT(e.target.value)} className="field" />
          <textarea value={b} onChange={(e) => setB(e.target.value)} rows={6} className="w-full border border-stone bg-transparent p-3 text-sm" />
          <div className="flex gap-3">
            <button onClick={() => { onSave({ title: t || null, body: b }); setEdit(false); }} className="btn-primary py-2">Save</button>
            <button onClick={() => setEdit(false)} className="btn-quiet">Cancel</button>
          </div>
        </div>
      ) : (
        <>
          {n.title && <h3 className="mt-2 font-serif text-xl">{n.title}</h3>}
          <p className="mt-2 line-clamp-6 whitespace-pre-line text-sm leading-relaxed text-charcoal">{n.body}</p>
          {n.citations && n.citations.length > 0 && (
            <ul className="mt-3 space-y-0.5 text-[0.72rem]">
              {n.citations.slice(0, 6).map((c) => <li key={c.url}><a href={c.url} target="_blank" rel="noopener noreferrer" className="link-underline text-greige">{c.title}</a></li>)}
            </ul>
          )}
          <div className="mt-3 flex gap-4">
            <button onClick={() => setEdit(true)} className="btn-quiet">Edit</button>
            <button onClick={onDelete} className="btn-quiet hover:text-unconfirmed">Delete</button>
          </div>
        </>
      )}
    </li>
  );
}
