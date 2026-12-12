"use client";

import { useState } from "react";
import type { ResearchLimits } from "@/lib/research/limits";

export function LimitsForm({ initial }: { initial: ResearchLimits }) {
  const [v, setV] = useState({ assistant_daily_per_user: 40, assistant_daily_anonymous: 5, ...initial });
  const [msg, setMsg] = useState<string | null>(null);
  const num = (k: keyof typeof v, label: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input type="number" min={0} value={Number(v[k])} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })} className="field" />
    </label>
  );
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await fetch("/api/admin/settings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(v) });
        setMsg(r.ok ? "Saved." : (await r.json()).error);
      }}
      className="grid max-w-3xl gap-6 md:grid-cols-2"
    >
      {num("daily_per_user", "Research jobs per signed-in user per day")}
      {num("daily_anonymous", "Research jobs per anonymous visitor per day (0 = sign-in required)")}
      {num("assistant_daily_per_user", "Assistant questions per user per day")}
      {num("assistant_daily_anonymous", "Assistant questions per anonymous visitor per day")}
      {num("monthly_budget_usd", "Monthly AI budget in USD (0 = no cap)")}
      <label className="flex items-center gap-3 pt-6 text-sm">
        <input type="checkbox" checked={v.academic_requires_login} onChange={(e) => setV({ ...v, academic_requires_login: e.target.checked })} /> Academic studies require sign-in
      </label>
      <div className="md:col-span-2">
        <button className="btn-primary py-2">Save limits</button>
        {msg && <span className="ml-4 text-sm text-greige">{msg}</span>}
      </div>
    </form>
  );
}
