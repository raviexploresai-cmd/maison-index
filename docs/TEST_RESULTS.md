# Test results

Run on 12 December 2026 in the build environment (no AI, search or Supabase keys, as none exist yet). Re-run after adding the free Gemini + Tavily provider.
Everything that could be tested without those accounts was tested. What still needs a live run is listed at the end.

## Automated checks

| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | Pass |
| Lint | `npm run lint` | Pass (0 errors, 0 warnings) |
| Production build | `npm run build` | Pass (all routes compile) |
| Unit and runner tests | `npm test` | 27 / 27 pass |
| Page and API smoke test against production server | `npm run smoke` | 31 / 31 pass |
| Database schema on PostgreSQL 16 with Supabase mocks | `bash supabase/tests/run-local.sh` | Applies cleanly, re-runs cleanly |
| Row-level security | same script | All privacy checks pass (below) |
| Seed data load | `supabase/seed.sql` on the test database, twice | 99 published designers + 24 stub people, 52 houses, 152 positions, 22 collections, 15 concepts, 98 design-language links, 242 sources; no duplicates on re-run |
| Responsive layout | headless Chrome at 390 px and 1440 px | Navigation menu, search, profiles, timelines usable |

### Unit and runner tests (`tests/`)
- Search is accent-, case- and typo-tolerant; uncurated people in leadership records are findable.
- Dataset integrity: every source id, house reference and concept link resolves; every designer has sources; every current position has sources and a verification date; slugs unique.
- Curated designer records always render the ten sections in the fixed order.
- Citation validation removes citations to sources that were not retrieved, downgrades the claim to Unconfirmed, and fills missing sections with “Reliable information not found.”
- Source harvesting only registers URLs actually returned by the search tools.
- Research job runner (with the network steps replaced by fixtures, everything else real): Quick and Detailed studies run end to end and store an AI-RESEARCHED DRAFT with ten sections; an ambiguous name stops at disambiguation with candidates; a non-designer produces no profile.

- Free provider selection: with no Claude key the app uses Gemini + Tavily; a Claude key upgrades it; `AI_PROVIDER=gemini` forces free; missing keys produce the right configuration message (GEMINI_API_KEY first, then TAVILY_API_KEY).
- Gemini path with a mocked Google API: structured JSON output, one repair pass for invalid JSON, token counting; identification uses Tavily results as numbered sources.
- Tavily search with a mocked API: results become numbered sources, credits are counted, and an exhausted free allowance gives a clear message.
- Live check: with a fake `GEMINI_API_KEY`, `/api/status` reported `ai: gemini, search: null`, research asked for `TAVILY_API_KEY`, and the assistant reached Google and returned “The Gemini API key was rejected.”

### Row-level security (`supabase/tests/rls.sql`)
- Signing up creates a `users` row automatically.
- A user sees their own notes and bookmarks; another user sees none and cannot modify them; anonymous visitors see none; **admins cannot read other users’ notes either**.
- A user cannot promote themselves to admin.
- Non-admins cannot write catalogue tables; admins can.

## The twelve acceptance tests from the brief

| # | Test | Status |
|---|---|---|
| 1 | Search for a designer in the database opens the saved profile | **Pass** (search, `/search`, and research endpoint all return the saved profile, e.g. “Galliano” → John Galliano) |
| 2 | Designer not in the database starts AI research and produces a draft | **Pass with fixtures; needs live run.** Pipeline, job storage, progress and draft creation verified with test fixtures. The real web search needs the free Gemini and Tavily keys. |
| 3 | Designer with several house associations shows an accurate career timeline | **Pass** (e.g. Jonathan Anderson, Raf Simons, Kim Jones; positions sorted, each with dates, sources and status) |
| 4 | Shared name gives disambiguation | **Pass with fixtures; needs live run** for the identification step |
| 5 | Quick Study gives a concise profile | **Pass with fixtures; needs live run** for content quality |
| 6 | Academic Study starts a deeper workflow | **Pass with fixtures** (4 research passes, higher effort, sign-in required by default); **needs live run** |
| 7 | Sources are clickable and support the research | **Pass** for curated data (numbered, linked, publisher, type, access date). AI citation validation unit-tested. Note: 159 of 242 curated sources are Wikipedia; see limitations. |
| 8 | Save a designer and see it in the library | **Built; needs Supabase** to run (bookmark API and workspace UI complete, RLS tested) |
| 9 | Personal note persists after sign-out and sign-in | **Built; needs Supabase** (notes stored in Postgres with owner-only RLS, tested at database level) |
| 10 | Compare two designers using real profile data | **Pass** for side-by-side record; AI analysis **needs live run** |
| 11 | Mobile usability | **Pass** (headless Chrome 390 px screenshots) |
| 12 | Missing API credential shows a configuration error | **Pass** (research and assistant return 503 with the missing key name and where to get it; pages show a notice; nothing crashes) |

## Still to verify after the accounts exist

1. A real Quick, Detailed and Academic study (quality, timing, cost) and a real ambiguous name.
2. Sign-up, email confirmation, sign-in, workspace persistence (TEST 8 and 9) on the deployed site.
3. Admin approve / reject / correct on a real AI draft, and a licensed image upload.
4. `npm run check:sources` from a normal network (the build environment blocks most websites, so links could not be checked here).
