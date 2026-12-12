/**
 * Smoke test against a running server: every page renders, unknown pages 404,
 * and AI endpoints return a clear configuration error (not a crash) when no
 * Claude key is set (spec TEST 12).   BASE_URL=http://localhost:3000 npm run smoke
 */
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const pages = ["/", "/research", "/designers", "/designers?capital=Paris&period=1990s", "/designers/matthieu-blazy", "/designers/virginie-viard", "/houses", "/houses/dior", "/houses/saint-laurent", "/runway", "/runway/mcqueen-ss-2001-voss", "/design-language", "/design-language/deconstruction", "/timelines", "/timelines?mode=designers&designers=raf-simons", "/compare?d=rei-kawakubo,martin-margiela", "/library", "/library?tab=sources", "/assistant", "/workspace", "/login", "/methodology", "/search?q=galiano", "/admin"];
let failed = 0;
const check = (ok: boolean, label: string, extra = "") => {
  console.log(`${ok ? "✓" : "✗"} ${label}${extra ? ` — ${extra}` : ""}`);
  if (!ok) failed++;
};

async function main() {
  for (const p of pages) {
    const r = await fetch(BASE + p);
    check(r.status === 200, `GET ${p}`, String(r.status));
  }
  check((await fetch(`${BASE}/designers/not-a-real-designer`)).status === 404, "unknown designer is 404");
  const s = await (await fetch(`${BASE}/api/search?q=ghesquiere`)).json();
  check(s.designers?.[0]?.slug === "nicolas-ghesquiere", "search is accent-insensitive");
  const status = await (await fetch(`${BASE}/api/status`)).json();
  const existing = await (await fetch(`${BASE}/api/research`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "Galliano", mode: "quick" }) })).json();
  check(existing.existing?.slug === "john-galliano", "saved profile is offered before new research");
  const bad = await fetch(`${BASE}/api/research`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "x" }) });
  check(bad.status === 400, "input validation rejects a one-letter query");
  if (!status.research) {
    const r = await fetch(`${BASE}/api/research`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "An Unknown Designer Name", mode: "quick" }) });
    const j = await r.json();
    check(r.status === 503 && (j.config?.key === "GEMINI_API_KEY" || j.config?.key === "TAVILY_API_KEY"), "TEST 12: missing AI/search key gives a configuration error", j.error);
  }
  if (!status.ai) {
    const a = await fetch(`${BASE}/api/assistant`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: "Who leads Chanel?" }) });
    check(a.status === 503, "TEST 12: assistant reports configuration error");
  }
  if (!status.supabase) {
    const w = await fetch(`${BASE}/api/workspace/notes`);
    check(w.status === 503, "workspace API explains Supabase is not configured");
  }
  console.log(failed ? `\n${failed} check(s) failed` : "\nAll smoke checks passed");
  process.exit(failed ? 1 : 0);
}
main();
