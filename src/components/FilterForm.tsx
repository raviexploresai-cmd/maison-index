"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

export interface FilterDef {
  name: string;
  label: string;
  options: { value: string; label: string }[];
}

/** GET filter form that updates the URL on change (works without JS via the submit button). */
export function FilterForm({ action, filters, search, children }: { action: string; filters: FilterDef[]; search?: string; children?: ReactNode }) {
  const router = useRouter();
  const params = useSearchParams();
  const update = (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const qs = new URLSearchParams();
    fd.forEach((v, k) => {
      if (typeof v === "string" && v.trim()) qs.set(k, v.trim());
    });
    router.replace(`${action}${qs.size ? `?${qs}` : ""}`, { scroll: false });
  };
  return (
    <form
      action={action}
      method="get"
      onChange={(e) => {
        if ((e.target as HTMLElement).tagName === "SELECT") update(e.currentTarget);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        update(e.currentTarget);
      }}
      className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      {search !== undefined && (
        <label className="sm:col-span-2 lg:col-span-5">
          <span className="label">Search</span>
          <input name="q" defaultValue={params.get("q") ?? ""} placeholder={search} className="field" />
        </label>
      )}
      {filters.map((f) => (
        <label key={f.name} className="block">
          <span className="label">{f.label}</span>
          <select name={f.name} defaultValue={params.get(f.name) ?? ""} className="field cursor-pointer appearance-none">
            <option value="">All</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="flex items-end gap-4 sm:col-span-2 lg:col-span-5">
        <button type="submit" className="btn-ghost py-2">
          Apply
        </button>
        <button
          type="button"
          className="btn-quiet"
          onClick={(e) => {
            e.currentTarget.form?.reset();
            router.replace(action, { scroll: false });
          }}
        >
          Clear filters
        </button>
        {children}
      </div>
    </form>
  );
}
