# Setting up and deploying ATELIER ATLAS (free version)

This guide needs no developer tools and **no payment**. Everything is done in web browsers. Allow about 30–45 minutes.
You will create four free accounts: **Google AI Studio** (AI), **Tavily** (web search), **Supabase** (database and sign-in) and **Vercel** (hosting). None of them asks for a credit card on the free plan.
Never paste keys into chat, email or GitHub; they go only into the Vercel settings screen.

> Free plans and their limits can change. The figures below were checked in December 2026.

---

## 1. Free AI key: Google Gemini (AI Studio)

1. Go to <https://aistudio.google.com> and sign in with a Google account.
2. Click **Get API key → Create API key**. Do **not** turn on billing; without billing the key stays on the free tier and can never charge you.
3. Copy the key somewhere private. You will paste it into Vercel as `GEMINI_API_KEY` in step 5.

What the free tier gives (measured December 2026; your exact limits are shown in AI Studio → Usage): the default model `gemini-3.5-flash-lite` allows about **15 requests a minute and 500 a day**. A Quick study uses about 4 requests, an Academic study about 10, so the AI side is rarely the limit.

Two things to know:
- On the free tier Google may use what is sent to the model to improve its products. The app only sends public research questions and web extracts, never notes or passwords.
- Gemini's free tier no longer includes free Google Search grounding for these models, which is why web search comes from Tavily (step 2).

## 2. Free web-search key: Tavily

1. Go to <https://app.tavily.com> and sign up (Google sign-in works). No card is needed.
2. Copy the API key shown on the dashboard (`tvly-…`). You will paste it into Vercel as `TAVILY_API_KEY`.

The free plan gives **1,000 credits a month**. Each search costs 1 credit. Roughly: a Quick study uses about 7 credits, Detailed about 12, Academic about 22, and an assistant question with "search the web" on uses 1. That is about **100–140 Quick studies a month**. When credits run out, research pauses until next month; the archive, saved profiles and the assistant (from the archive) keep working.

## 3. Free database and sign-in: Supabase

1. Go to <https://supabase.com>, create an account and click **New project** (Free plan). Pick a region near your users and save the database password in a password manager (the app does not need it).
2. When the project is ready, open **SQL Editor → New query**.
3. Open [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) on GitHub, click **Raw**, copy everything, paste it into the SQL editor and click **Run**. It should finish with “Success. No rows returned.” (It is safe to run again.)
4. New query again. Open [`supabase/seed.sql`](../supabase/seed.sql) → **Raw**, copy all, paste, **Run**. This loads the 99 designers, 52 houses, 152 leadership records, 22 collections, 15 design concepts and 242 sources. (It is about 550 KB; if the editor struggles, a developer can run `npm run db:seed` instead.)
5. **Project Settings → API Keys**: copy the **Project URL**, the **Publishable key** (`sb_publishable_…`) and the **Secret key** (`sb_secret_…`). Older projects show “anon” and “service_role” keys instead; those work too.
6. **Authentication → Sign In / Providers → Email**: keep Email enabled. “Confirm email” on is recommended.
7. **Authentication → URL Configuration**: after deployment (step 5) set **Site URL** to your Vercel address (for example `https://atelier-atlas.vercel.app`) and add `https://atelier-atlas.vercel.app/auth/callback` under **Redirect URLs**.

Free-plan notes: a free project **pauses after 7 days with little activity**. Your data is kept; open the Supabase dashboard and click **Resume project** (possible for up to a year). The built-in email sender is rate-limited and meant for testing, which is fine for a small number of sign-ups.

## 4. Code (already done)

The code lives at <https://github.com/raviexploresai-cmd/maison-index>.

## 5. Free hosting: Vercel Hobby

1. Go to <https://vercel.com> and sign up with your GitHub account. Choose the **Hobby** (free) plan. Hobby is for personal, non-commercial projects.
2. **Add New → Project**, choose `atelier-atlas`, keep the detected framework (**Next.js**) and do not change build settings.
3. Before clicking Deploy, open **Environment Variables** and add (names exactly as written):

| Name | Value |
|---|---|
| `GEMINI_API_KEY` | your Google AI Studio key from step 1 |
| `TAVILY_API_KEY` | your Tavily key from step 2 |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (or anon) key |
| `SUPABASE_SECRET_KEY` | Supabase secret (or service_role) key |
| `ADMIN_EMAILS` | the email address you will sign up with, e.g. `you@example.com` |
| `NEXT_PUBLIC_SITE_URL` | your site address, e.g. `https://atelier-atlas.vercel.app` (you can fix this after the first deploy) |

   Optional: `GEMINI_MODEL` (default `gemini-3.5-flash-lite`), `DAILY_RESEARCH_LIMIT`, `ANON_DAILY_RESEARCH_LIMIT`.
4. Click **Deploy**. When it finishes, open the address Vercel shows.
5. If the address differs from what you entered for `NEXT_PUBLIC_SITE_URL`, update it under **Settings → Environment Variables**, then **Deployments → ⋯ → Redeploy**. Also update Supabase step 3.7.

**Function duration:** Hobby functions can run for up to 5 minutes, which is what the research routes ask for. Long studies continue across several runs automatically.

## 6. Become admin

Open the site, click **Sign in → Create account** with the email you put in `ADMIN_EMAILS`, confirm the email, then sign in. An **Admin** link appears in the header.

## 7. Set limits (protects the free quotas)

Admin → **Limits & usage**: research jobs per user per day, per anonymous visitor (0 = sign-in required), assistant questions, and whether Academic studies need sign-in. Setting anonymous research to 0 is the easiest way to keep the free Tavily credits for yourself and signed-in users. On the free setup the cost counter stays at $0; the usage counters show how much of the free quotas is used (Tavily credits are counted as web searches).

## 8. Check it works

- Home page loads; header shows all ten sections.
- `/api/status` shows `"ai": "gemini", "search": "tavily", "research": true, "supabase": true, "supabaseAdmin": true` (it never shows the keys themselves).
- AI Designer Search → type a designer not in the archive → Quick → watch progress → profile opens marked AI-RESEARCHED DRAFT.
- Admin → Review queue → approve it.

## Keys and secrets

- Only variables beginning with `NEXT_PUBLIC_` reach the browser; the Gemini, Tavily and Supabase secret keys are used only on the server.
- If a key leaks, delete it in AI Studio, Tavily or Supabase, add a new one in Vercel, then redeploy.

## Optional paid upgrade: Claude

Everything above is free. If you ever want deeper research (Claude reads full web pages with its own search tool and generally writes stronger profiles), add `ANTHROPIC_API_KEY` from <https://console.anthropic.com> in Vercel and redeploy. The app then uses Claude automatically (set `AI_PROVIDER=gemini` to stay free while keeping the key). This costs money per use, so set a monthly spend limit in the Claude Console and in Admin → Limits.

## Adding licensed images

Admin → Content → **Licensed images** → Add new. Upload the file (or paste a URL), fill in source, source URL, photographer, copyright and licence, and tick **display_allowed** only if the licence permits display on this site. Designer portraits use the `portrait` JSON field on the designer record with the same information.

## API reference (for developers)

| Method & path | Purpose |
|---|---|
| `GET /api/search?q=` | Archive search (designers, people, houses, concepts, collections) |
| `POST /api/research` `{query, mode, designerSlug?, chosenIdentity?, force?}` | Returns `existing` profile or starts a job (202) |
| `GET /api/research/jobs/:id` | Job progress; resumes stalled jobs |
| `POST /api/research/jobs/:id` `{action: choose|retry|research_anyway}` | Disambiguation, retry, override |
| `GET /api/profiles/:id` | Stored AI profile |
| `POST /api/assistant` `{question, history, web}` | Grounded, cited answer |
| `POST /api/compare` `{designers: [slug…]}` | Cited comparative analysis |
| `/api/workspace/{bookmarks,notes,lists,lists/items}` | Private workspace (signed-in) |
| `/api/admin/{records,profiles/:id,settings,upload}` | Admin only |
| `GET /api/status` | Which services are configured (no secrets) |
