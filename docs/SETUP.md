# Setting up and deploying MAISON INDEX

This guide assumes no developer tools. Everything is done in web browsers. Allow about 30–45 minutes.
You will create three accounts: **Anthropic (Claude API)**, **Supabase** (database and sign-in) and **Vercel** (hosting). Never paste keys into chat, email or GitHub; they go only into the Vercel settings screen.

---

## 1. Claude API key (AI research, assistant, comparison)

1. Go to <https://console.anthropic.com> and sign in or create an account.
2. Add a payment method under **Settings → Billing**. Set a **monthly spend limit** there as a hard safety cap (for example $50). The app also has its own limits (step 6).
3. Make sure **web search** is allowed for your organisation (Console → Settings → Privacy / tools). AI research depends on it.
4. Go to **API Keys → Create Key**, name it `maison-index`, and copy it somewhere private. You will paste it into Vercel in step 4.

**Cost guide (list prices, December 2026):** Claude Opus 5.5 costs $4 per million input tokens and $20 per million output tokens; web search costs $10 per 1,000 searches. A Quick study typically uses up to 6 searches, Detailed up to 14, Academic up to about 32, plus page reads and writing. Check real costs in the Console after your first few studies; the admin dashboard shows estimates.

## 2. Supabase project (database, accounts, image storage)

1. Go to <https://supabase.com>, create an account and click **New project**. Pick a region near your users and save the database password in a password manager (the app does not need it).
2. When the project is ready, open **SQL Editor → New query**.
3. Open [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql) on GitHub, click **Raw**, copy everything, paste it into the SQL editor and click **Run**. It should finish with “Success. No rows returned.” (It is safe to run again.)
4. New query again. Open [`supabase/seed.sql`](../supabase/seed.sql) → **Raw**, copy all, paste, **Run**. This loads the 99 designers, 52 houses, 152 leadership records, 22 collections, 15 design concepts and 242 sources. (It is about 550 KB; if the editor struggles, a developer can run `npm run db:seed` instead.)
5. **Project Settings → API Keys**: copy the **Project URL**, the **Publishable key** (`sb_publishable_…`) and the **Secret key** (`sb_secret_…`). Older projects show “anon” and “service_role” keys instead; those work too.
6. **Authentication → Sign In / Providers → Email**: keep Email enabled. “Confirm email” on is recommended.
7. **Authentication → URL Configuration**: after deployment (step 4) set **Site URL** to your Vercel address (for example `https://maison-index.vercel.app`) and add `https://maison-index.vercel.app/auth/callback` under **Redirect URLs**.

The default Supabase email service is rate-limited and meant for testing. For real users, add your own SMTP provider under **Authentication → Emails → SMTP settings**.

## 3. Push access (already done)

The code lives at <https://github.com/raviexploresai-cmd/maison-index>.

## 4. Deploy on Vercel

1. Go to <https://vercel.com> and sign up with your GitHub account.
2. **Add New → Project**, choose `maison-index`, keep the detected framework (**Next.js**) and do not change build settings.
3. Before clicking Deploy, open **Environment Variables** and add (names exactly as written):

| Name | Value |
|---|---|
| `ANTHROPIC_API_KEY` | your Claude key from step 1 |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (or anon) key |
| `SUPABASE_SECRET_KEY` | Supabase secret (or service_role) key |
| `ADMIN_EMAILS` | the email address you will sign up with, e.g. `you@example.com` |
| `NEXT_PUBLIC_SITE_URL` | your site address, e.g. `https://maison-index.vercel.app` (you can fix this after the first deploy) |

   Optional: `ANTHROPIC_MODEL` (default `claude-opus-5-5`), `DAILY_RESEARCH_LIMIT`, `ANON_DAILY_RESEARCH_LIMIT`, `SEARCH_PROVIDER` / `TAVILY_API_KEY`.
4. Click **Deploy**. When it finishes, open the address Vercel shows.
5. If the address differs from what you entered for `NEXT_PUBLIC_SITE_URL`, update it under **Settings → Environment Variables**, then **Deployments → ⋯ → Redeploy**. Also update Supabase step 2.7.

**Function duration:** research routes ask for up to 300 seconds per invocation and long studies continue across several invocations automatically. Vercel’s current plans with Fluid Compute allow this; if your plan caps functions at a shorter duration, use Quick and Detailed modes and consider upgrading for Academic studies.

## 5. Become admin

Open the site, click **Sign in → Create account** with the email you put in `ADMIN_EMAILS`, confirm the email, then sign in. An **Admin** link appears in the header.

## 6. Set limits

Admin → **Limits & usage**: research jobs per user per day, per anonymous visitor (0 = sign-in required), assistant questions, monthly AI budget, and whether Academic studies need sign-in. When the monthly budget is reached, new AI work stops and saved profiles stay available.

## 7. Check it works

- Home page loads; header shows all ten sections.
- `/api/status` shows `"claude": true, "supabase": true, "supabaseAdmin": true` (it never shows the keys themselves).
- AI Designer Search → type a designer not in the archive → Quick → watch progress → profile opens marked AI-RESEARCHED DRAFT.
- Admin → Review queue → approve it.

## Keys and secrets

- Only variables beginning with `NEXT_PUBLIC_` reach the browser; the Claude key and Supabase secret key are used only on the server.
- If a key leaks, revoke it in the Claude Console or Supabase and add a new one in Vercel, then redeploy.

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
