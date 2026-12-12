"use client";

import { useEffect, useState } from "react";
import type { ColType, TableSpec } from "@/lib/admin/tables";

type Row = Record<string, unknown>;

const toField = (t: ColType, v: unknown) => (t === "array" ? (Array.isArray(v) ? v.join("\n") : "") : t === "json" ? (v ? JSON.stringify(v, null, 2) : "") : t === "bool" ? Boolean(v) : v == null ? "" : String(v));

export function ContentEditor({ tables }: { tables: TableSpec[] }) {
  const [table, setTable] = useState(tables[0].table);
  const spec = tables.find((t) => t.table === table)!;
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [msg, setMsg] = useState<string | null>(null);

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);
  useEffect(() => {
    let alive = true;
    fetch(`/api/admin/records?table=${table}&q=${encodeURIComponent(q)}`)
      .then(async (r) => ({ ok: r.ok, j: await r.json() }))
      .then(({ ok, j }) => {
        if (!alive) return;
        if (ok) setRows(j.rows);
        else setMsg(j.error);
      })
      .catch(() => alive && setMsg("Could not load records."));
    return () => {
      alive = false;
    };
  }, [table, q, version]);

  const open = (row: Row | null) => {
    setEditing(row ?? {});
    setForm(Object.fromEntries(Object.entries(spec.columns).map(([c, t]) => [c, toField(t, row?.[c])])));
    setMsg(null);
  };
  const save = async () => {
    const r = await fetch("/api/admin/records", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ table, row: form, id: editing?.id }) });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    setMsg("Saved.");
    setEditing(null);
    load();
  };
  const remove = async (row: Row) => {
    if (!window.confirm(`Delete this record? This cannot be undone.`)) return;
    const key = String(row[spec.key]);
    const extra = table === "designer_design_languages" ? `&concept=${row.concept_slug}` : "";
    const r = await fetch(`/api/admin/records?table=${table}&key=${encodeURIComponent(key)}${extra}`, { method: "DELETE" });
    if (r.ok) load();
    else setMsg((await r.json()).error);
  };
  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const j = await r.json();
    if (!r.ok) return setMsg(j.error);
    setForm((f) => ({ ...f, url: j.url }));
    setMsg("Uploaded. Complete the licence fields before allowing display.");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {tables.map((t) => (
          <button key={t.table} onClick={() => { setTable(t.table); setEditing(null); setQ(""); }} className={`chip ${table === t.table ? "chip-active" : ""}`}>
            {t.label}
          </button>
        ))}
      </div>
      {msg && <p className="text-sm text-bronze">{msg}</p>}
      {editing ? (
        <div className="space-y-5 border border-ink p-6">
          <p className="label">{editing[spec.key] ? `Edit ${String(editing[spec.title] ?? editing[spec.key])}` : `New ${spec.label.toLowerCase()}`}</p>
          {table === "collection_images" && (
            <label className="block text-sm">
              <span className="label">Upload licensed image (JPEG/PNG/WebP, max 8 MB)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} className="mt-2 block" />
            </label>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            {Object.entries(spec.columns).map(([col, t]) => (
              <label key={col} className={`block ${t === "textarea" || t === "json" || t === "array" ? "md:col-span-2" : ""}`}>
                <span className="label">
                  {col}
                  {spec.required.includes(col) && " *"}
                  {t === "array" && " (one per line)"}
                </span>
                {typeof t === "object" ? (
                  <select value={String(form[col] ?? "")} onChange={(e) => setForm({ ...form, [col]: e.target.value })} className="field">
                    <option value="">—</option>
                    {t.enum.map((v) => <option key={v} value={v}>{v}</option>)}
                  </select>
                ) : t === "bool" ? (
                  <input type="checkbox" checked={Boolean(form[col])} onChange={(e) => setForm({ ...form, [col]: e.target.checked })} className="mt-3 block" />
                ) : t === "textarea" || t === "json" || t === "array" ? (
                  <textarea value={String(form[col] ?? "")} onChange={(e) => setForm({ ...form, [col]: e.target.value })} rows={t === "array" ? 3 : 5} className="mt-1 w-full border border-stone bg-transparent p-2 font-mono text-[0.8rem]" />
                ) : (
                  <input value={String(form[col] ?? "")} onChange={(e) => setForm({ ...form, [col]: e.target.value })} className="field" type={t === "int" ? "number" : "text"} />
                )}
              </label>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={save} className="btn-primary py-2">Save</button>
            <button onClick={() => setEditing(null)} className="btn-quiet">Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-4">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${spec.label.toLowerCase()}…`} className="field max-w-sm" />
            <button onClick={() => open(null)} className="btn-primary py-2">Add new</button>
          </div>
          <ul className="divide-y divide-stone/70 border-y border-stone/70 text-sm">
            {rows.map((r, i) => (
              <li key={String(r.id ?? r.slug ?? i) + i} className="flex items-center justify-between gap-4 py-2.5">
                <span>
                  <span className="font-serif text-lg">{String(r[spec.title] ?? r[spec.key])}</span>
                  <span className="ml-3 text-greige">{["designer_slug", "house_slug", "status", "start_date", "year", "verification"].filter((c) => r[c] != null).map((c) => String(r[c])).join(" · ")}</span>
                </span>
                <span className="flex gap-4">
                  <button onClick={() => open(r)} className="btn-quiet">Edit</button>
                  <button onClick={() => remove(r)} className="btn-quiet hover:text-unconfirmed">Delete</button>
                </span>
              </li>
            ))}
            {!rows.length && <li className="py-4 text-greige">No records.</li>}
          </ul>
        </>
      )}
    </div>
  );
}
