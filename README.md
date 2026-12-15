# ATELIER ATLAS

**Global luxury fashion intelligence and design research platform.**
Discover the designers, creative philosophies, collections and craftsmanship shaping the global language of fashion.

> Status (12 December 2026): the application is built, tested locally and pushed to GitHub. **It is not deployed yet.** It runs entirely on free plans: deployment needs a free Google Gemini key, a free Tavily key, a free Supabase project and a free Vercel Hobby account; see [docs/SETUP.md](docs/SETUP.md).

## What it does

| Area | Route | Notes |
|---|---|---|
| Home | `/` | Editorial homepage, sections A–I (featured designers, current creative leadership, recent runway, design-language spotlight, discovery, heritage, creative evolution, research spotlight, start research). |
| AI Designer Search | `/research` | Checks the archive first and offers the saved profile (with refresh). Otherwise identifies the person (disambiguation, non-designer handling), researches across sources, cross-checks, validates citations and saves an **AI-researched draft** in the fixed ten-section format. Quick / Detailed / Academic modes. Never ends at “not found”. |
| Designers | `/designers`, `/designers/[slug]` | 99 curated designers; filters for country, nationality, capital, philosophy, house, career stage, category and period. Profiles always use the ten sections (01 Identity … 10 References) with verification badges and sources. |
| Fashion Houses | `/houses`, `/houses/[slug]` | 52 houses: history, codes, craftsmanship, every creative director on record, current leadership with announcement / start / first-collection dates kept separate. |
| Runway Archive | `/runway`, `/runway/[slug]` | 22 documented collections with filters and a licence-aware gallery. |
| Design Language | `/design-language` | 15 concepts, each with definition, history, characteristics, materials, silhouettes, construction, designers, houses, collections and further reading. |
| Creative Timelines | `/timelines` | Interactive house-by-house or designer-career timelines with period comparison and per-tenure dates and sources. |
| Research Library | `/library` | All AI studies (drafts and approved) and the 242-entry source register. |
| AI Fashion Assistant | `/assistant` | Answers from the archive first, then live web search; cites sources; labels interpretation; save answers as private notes. |
| My Workspace | `/workspace` | Bookmarks, research status (To Study / Currently Studying / Completed / Revisit Later), private notes, design observations, saved answers, custom lists. |
| Compare | `/compare` | Two to four designers side by side plus optional cited AI analysis. |
| Admin | `/admin` | Review queue (approve, reject, correct content and verification, archive), content editor for designers, houses, leadership, collections, licensed images, iconic works, collaborations, career records and sources, image upload, limits, usage and error log. |

## Stack

Next.js 16 (App Router, TypeScript) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, row-level security) · AI: Google Gemini free tier (`gemini-3.5-flash-lite`) with Tavily free web search by default, or the optional paid Claude API (`claude-opus-5-5`, server-side web search and fetch) · deploys to Vercel Hobby (free).

The site works in three levels:

1. **No keys at all:** the full curated archive is browsable from the bundled dataset. AI features and accounts show a clear “not configured” message (spec TEST 12).
2. **AI keys only (Gemini + Tavily, free):** AI research works and results are kept in server memory (lost on restart). Use only for trying it out.
3. **Gemini + Tavily + Supabase (recommended, all free):** everything persists; accounts, workspace and admin work.

The AI provider is pluggable (`src/lib/ai/llm.ts`): with no `ANTHROPIC_API_KEY` the app uses free Gemini automatically; adding a Claude key upgrades it, and `AI_PROVIDER=gemini` keeps it free.

## Quick start (developers)

```bash
npm install
cp .env.example .env.local   # fill in what you have
npm run dev                  # http://localhost:3000
```

| Script | Purpose |
|---|---|
| `npm run dev` / `build` / `start` | Develop, build, serve |
| `npm run typecheck` · `npm run lint` | Type and lint checks |
| `npm test` | Unit tests and research-runner tests (no network needed) |
| `npm run smoke` | Checks every page and API against a running server (`BASE_URL=…`) |
| `npm run db:seed` | Loads the curated dataset into Supabase (or paste `supabase/seed.sql` in the SQL Editor) |
| `npm run check:sources` | Checks that every source URL in the dataset still responds |
| `bash supabase/tests/run-local.sh` | Applies the schema to a local Postgres and runs the privacy (RLS) checks |

## Project layout

```
src/app/            pages and API routes
src/components/     UI (ProfileView, ResearchConsole, TimelineExplorer, WorkspaceBoard, admin/…)
src/lib/seed/       curated dataset: sources, houses, designers, positions, collections, concepts
src/lib/research/   research engine: providers (Tavily free search / Claude web search), pipeline, runner, schema, limits
src/lib/data/       catalogue (Supabase or bundled), storage of jobs and profiles
src/lib/ai/         provider layer (Gemini free / Claude), grounded answers for assistant and comparison
supabase/           migration, seed.sql, local RLS tests
docs/               setup, deployment, test results
```

## How research is kept honest

- Every claim carries **Verified / Partially verified / Unconfirmed / Analytical interpretation**; new AI profiles are marked **AI-RESEARCHED DRAFT** until an admin approves them.
- Citations are checked against the pages actually retrieved during that study. Any other citation is removed and the claim downgraded. Empty sections read “Reliable information not found.”
- Appointment announcements, start dates, departures and first collections are stored separately.
- No photographs are generated. Images show only after an admin records source, photographer, copyright, licence and display permission.
- No paywall or log-in bypass; the web is read only through the search provider within its terms.
- Personal notes are private by database policy (tested: other users, anonymous visitors and even admins cannot read them).
- AI spend is capped by per-user and anonymous daily limits and a monthly budget, all editable by admins.
- AI use is free by default and capped by the free quotas themselves. When the optional Claude upgrade is used, Claude requests use Anthropic’s server-side refusal fallback (`server-side-fallback-2026-07-01`, `fallbacks: "default"`), which reroutes a declined request to a fallback model by category.

## Documentation

- [docs/SETUP.md](docs/SETUP.md): accounts, keys, database, deployment, admin (step by step)
- [docs/TEST_RESULTS.md](docs/TEST_RESULTS.md): what was tested and how
- [DEVELOPMENT_CHECKLIST.md](DEVELOPMENT_CHECKLIST.md): phase checklist, limitations and future improvements
