# ATELIER ATLAS development checklist

Legend: [x] done and tested · [~] built, needs live accounts to test · [ ] not done

## Phase 1 — Foundation
- [x] Next.js 16, TypeScript, App Router, Tailwind 4, design system (ivory / charcoal / stone / bronze, Cormorant Garamond + Inter)
- [x] Ten-item navigation, global search with live suggestions, mobile menu
- [x] Homepage hero (exact headline, copy, buttons) and sections A–I
- [~] Large editorial hero photograph: CSS pleat artwork used until a licensed photograph is supplied

## Phase 2 — Core directory
- [x] Discover Designers with all eight filters and the twelve categories
- [x] Fashion-house directory (52) and profiles with leadership history
- [x] Search results page that never dead-ends (always offers AI research)
- [x] Designer profile template: fixed ten sections, verification badges, numbered clickable references

## Phase 3 — Database
- [x] Supabase schema: all 20 recommended tables + usage_events, app_settings, error_log
- [x] Many-to-many designer ⇄ house positions with role, scope, announced / start / end / first collection, status, sources, verification date
- [x] Indexes, constraints, generated search columns, trigram indexes
- [x] Row-level security (tested), private notes, storage bucket for licensed images
- [x] Supabase Auth: password, sign-up with confirmation, email link; session refresh proxy
- [x] Seed (`supabase/seed.sql`, `npm run db:seed`), tested idempotent
- [~] Live Supabase project

## Phase 4 — AI research engine
- [x] Claude API (`claude-opus-5-5`), server-side only, refusal fallback enabled
- [x] Search-provider abstraction: Claude web search + web fetch (default) or Tavily
- [x] Identify → gather (1/2/4 passes) → synthesize (structured output) → validate citations → store
- [x] Source ranking, claim-to-source mapping, contradictions, research gaps, citation report
- [x] Async jobs with stage persistence, lease, self-continuation, stale-job resume, retry
- [~] Live research run

## Phase 5 — Research experience
- [x] Quick / Detailed / Academic choice before research
- [x] Progress, loading, error, retry, disambiguation, non-designer handling, “research anyway”
- [x] Saved-profile check, refresh research, research history per designer
- [x] AI-RESEARCHED DRAFT labelling until approval

## Phase 6 — Research modules
- [x] Runway archive with seven filters and licence-aware gallery
- [x] Design-language library: 15 concepts × 10 fields, designer associations with reasons
- [x] Interactive creative timelines (by house or designer, period comparison, dates, sources, links to collections)
- [x] Comparison tool (2–4 designers) + cited AI analysis

## Phase 7 — Workspace
- [~] Bookmarks (designers, houses, collections, concepts), research status board, notes, observations, saved answers, custom lists

## Phase 8 — Assistant
- [~] Archive-first, web-backed answers with citations; interpretation labelled; save as note

## Phase 9 — Admin
- [~] Review queue (approve, reject, correct text and verification, archive), content editor for 10 tables, image upload, limits, usage, errors

## Phase 10 — Quality
- [x] Type check, lint, build, 27 tests, 31 smoke checks, RLS tests, mobile screenshots (see docs/TEST_RESULTS.md)

## Phase 11 — Deployment
- [x] Free version: pluggable AI provider (free Gemini by default, Claude optional), Tavily free web search
- [x] Step-by-step guide for free accounts only (docs/SETUP.md), .env.example
- [ ] Deployed to Vercel (waiting for accounts and keys)

---

## Known limitations
1. **Not deployed yet.** Needs free Google AI Studio, Tavily, Supabase and Vercel Hobby accounts.
2. **AI research has not run against a live AI or search API** (no keys in the build environment). The Gemini and Claude paths are tested with mocked APIs; a request with a fake Gemini key reached Google and was correctly reported as a rejected key. Real output quality and timing must be checked after the keys are added.
2a. **Free-tier trade-offs.** Gemini Flash-Lite writes less thorough profiles than Claude, and Tavily returns page extracts rather than whole pages, so free studies may have more “Reliable information not found.” sections. Free quotas (about 500 Gemini requests a day, 1,000 Tavily credits a month) cap usage; Google may use free-tier prompts to improve its products. Free Google Search grounding is not available for these Gemini models, which is why Tavily is used.
3. **No photographs.** No images with confirmed display rights were available, so the site uses designed placeholders and links to original coverage. Admins can upload licensed images with full licence metadata.
4. **Source mix.** 159 of the 242 curated sources are Wikipedia articles (used for long-established biographical and historical facts). All 2025–2026 leadership changes cite official or press sources. The brief asks to treat encyclopaedias as secondary; replacing these with primary sources is the first editorial task.
5. **Links not machine-checked here.** The build environment blocks most websites; run `npm run check:sources` once from a normal connection.
6. **Curated profiles are summaries.** Iconic works, collaborations and detailed career entries are empty for curated designers until an AI study is run or an editor adds them; empty sections say “Reliable information not found.”
7. **Collections are limited to 22.** Recent descriptions record only what coverage reported; deeper analysis is left empty rather than invented.
8. **Leadership is accurate as of 12 December 2026** and will go out of date. Saint Laurent and Alaïa had no officially named successor on that date.
9. **Without Supabase,** AI results live in server memory and disappear on restart; accounts, workspace and admin are unavailable.
10. **Default Supabase email** is rate-limited; add SMTP for real users.
11. **Cost estimates** are $0 on the free setup; with the Claude upgrade they use list prices and are approximate.

## Future improvements
1. Replace Wikipedia citations with official biographies, museum records and press, starting with current creative directors.
2. Licensed image partnerships (museum open-access collections, brand press rooms) and a portrait for every designer.
3. Scheduled leadership check (weekly job that researches each house’s current creative director and queues changes for review).
4. Expand the runway archive collection by collection from official archives and runway reviews.
5. Collection-level AI studies and a garment / technique index (pleating, bias cut, tailoring) linking looks across designers.
6. Export of profiles and notes to PDF and citation formats (Chicago, Harvard) for academic use.
7. Shared lists for study groups, with notes still private by default.
8. Full-text search across AI studies using Postgres search columns already in the schema.
9. Background job queue (e.g. Supabase queues or Vercel Workflow) to replace self-continuation for very long Academic studies.
10. Evaluation set of known designers to measure AI study accuracy over time.
