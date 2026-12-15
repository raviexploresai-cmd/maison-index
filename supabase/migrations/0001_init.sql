-- ═══════════════════════════════════════════════════════════════════════════
-- ATELIER ATLAS — database schema (Supabase / PostgreSQL)
-- Run in Supabase → SQL Editor, or `supabase db push`.
-- ═══════════════════════════════════════════════════════════════════════════

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
grant usage on schema extensions to anon, authenticated, service_role;

-- Immutable unaccent wrapper so it can be used in generated columns / indexes.
create or replace function public.f_unaccent(text) returns text
language sql immutable parallel safe strict as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

-- array_to_string is only STABLE; this wrapper is safe for text[] and usable in generated columns.
create or replace function public.f_join(text[]) returns text
language sql immutable parallel safe as $$ select coalesce(array_to_string($1, ' '), '') $$;

-- ───────────────────────────── users ─────────────────────────────
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin')
$$;

-- ───────────────────────────── shared enums (as checks) ─────────────────────────────
-- verification: verified | partially_verified | unconfirmed | analytical_interpretation | ai_researched_draft
-- record status: published | draft | stub | archived

-- ───────────────────────────── research sources ─────────────────────────────
create table if not exists public.research_sources (
  id text primary key,
  title text not null,
  publisher text,
  author text,
  published_at text,
  url text not null,
  source_type text not null default 'other',
  accessed_at date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists research_sources_url_idx on public.research_sources (url);

-- ───────────────────────────── fashion houses ─────────────────────────────
create table if not exists public.fashion_houses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  founders text[] not null default '{}',
  founded_year int,
  headquarters text,
  country text,
  parent_company text,
  background text,
  philosophy text,
  signature_products text[] not null default '{}',
  craftsmanship text[] not null default '{}',
  materials text[] not null default '{}',
  brand_codes text[] not null default '{}',
  notable_collaborations text[] not null default '{}',
  leadership_note text,
  source_ids text[] not null default '{}',
  verification text not null default 'partially_verified',
  status text not null default 'published' check (status in ('published', 'draft', 'stub', 'archived')),
  search tsvector generated always as (
    to_tsvector('simple', public.f_unaccent(coalesce(name, '') || ' ' || coalesce(country, '') || ' ' || public.f_join(founders)))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fashion_houses_search_idx on public.fashion_houses using gin (search);
create index if not exists fashion_houses_name_trgm on public.fashion_houses using gin (name extensions.gin_trgm_ops);

-- ───────────────────────────── designers ─────────────────────────────
create table if not exists public.designers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  aka text[] not null default '{}',
  nationality text,
  country text,
  born text,
  died text,
  education text[] not null default '{}',
  capitals text[] not null default '{}',
  categories text[] not null default '{}',
  career_stage text check (career_stage in ('established', 'emerging', 'independent', 'historical')),
  period text,
  intro text,
  portrait jsonb,
  source_ids text[] not null default '{}',
  verification text not null default 'partially_verified',
  origin text not null default 'curated' check (origin in ('curated', 'ai')),
  status text not null default 'published' check (status in ('published', 'draft', 'stub', 'archived')),
  search tsvector generated always as (
    to_tsvector('simple', public.f_unaccent(coalesce(name, '') || ' ' || public.f_join(aka) || ' ' || coalesce(nationality, '')))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists designers_search_idx on public.designers using gin (search);
create index if not exists designers_name_trgm on public.designers using gin (public.f_unaccent(name) extensions.gin_trgm_ops);
create index if not exists designers_categories_idx on public.designers using gin (categories);
create index if not exists designers_capitals_idx on public.designers using gin (capitals);

-- ───────────────────────────── designer ⇄ house positions (many-to-many) ─────────────────────────────
create table if not exists public.designer_positions (
  id uuid primary key default gen_random_uuid(),
  designer_slug text not null references public.designers (slug) on update cascade on delete cascade,
  house_slug text not null references public.fashion_houses (slug) on update cascade on delete cascade,
  role text not null,
  scope text not null default 'all' check (scope in ('all', 'womenswear', 'menswear', 'haute_couture', 'accessories', 'ready_to_wear', 'line')),
  announced text,
  start_date text,
  end_date text,
  first_collection text,
  status text not null check (status in ('current', 'former', 'announced', 'founder')),
  source_ids text[] not null default '{}',
  verification text not null default 'partially_verified',
  verified_on date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (designer_slug, house_slug, role, start_date)
);
create index if not exists positions_designer_idx on public.designer_positions (designer_slug);
create index if not exists positions_house_idx on public.designer_positions (house_slug, status);

-- ───────────────────────────── career experiences (education, early jobs, awards) ─────────────────────────────
create table if not exists public.career_experiences (
  id uuid primary key default gen_random_uuid(),
  designer_slug text not null references public.designers (slug) on update cascade on delete cascade,
  kind text not null check (kind in ('education', 'employment', 'award', 'label', 'mentor', 'achievement')),
  organisation text,
  role text,
  start_date text,
  end_date text,
  description text,
  source_ids text[] not null default '{}',
  verification text not null default 'unconfirmed',
  created_at timestamptz not null default now()
);
create index if not exists career_designer_idx on public.career_experiences (designer_slug);

-- ───────────────────────────── collections ─────────────────────────────
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  designer_slugs text[] not null default '{}',
  house_slug text references public.fashion_houses (slug) on update cascade on delete set null,
  season text not null,
  year int not null,
  fashion_week text,
  collection_type text not null default 'ready_to_wear',
  gender text not null default 'womenswear',
  description text,
  inspiration text,
  analysis text,
  key_looks text[] not null default '{}',
  materials text[] not null default '{}',
  silhouettes text[] not null default '{}',
  source_ids text[] not null default '{}',
  verification text not null default 'partially_verified',
  status text not null default 'published' check (status in ('published', 'draft', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists collections_house_idx on public.collections (house_slug, year desc);
create index if not exists collections_designers_idx on public.collections using gin (designer_slugs);

create table if not exists public.collection_images (
  id uuid primary key default gen_random_uuid(),
  collection_slug text not null references public.collections (slug) on update cascade on delete cascade,
  url text not null,
  source text not null,
  source_url text not null,
  photographer text,
  copyright text,
  licence text not null,
  attribution text,
  display_allowed boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- ───────────────────────────── design languages ─────────────────────────────
create table if not exists public.design_languages (
  slug text primary key,
  name text not null,
  definition text,
  history text,
  characteristics text[] not null default '{}',
  materials text[] not null default '{}',
  silhouettes text[] not null default '{}',
  construction text[] not null default '{}',
  houses text[] not null default '{}',
  collections text[] not null default '{}',
  further_reading jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

create table if not exists public.designer_design_languages (
  designer_slug text not null references public.designers (slug) on update cascade on delete cascade,
  concept_slug text not null references public.design_languages (slug) on update cascade on delete cascade,
  reason text not null,
  verification text not null default 'analytical_interpretation',
  primary key (designer_slug, concept_slug)
);

-- ───────────────────────────── iconic works & collaborations ─────────────────────────────
create table if not exists public.iconic_works (
  id uuid primary key default gen_random_uuid(),
  designer_slug text references public.designers (slug) on update cascade on delete cascade,
  house_slug text references public.fashion_houses (slug) on update cascade on delete set null,
  title text not null,
  kind text,
  year text,
  relevance text,
  source_ids text[] not null default '{}',
  verification text not null default 'unconfirmed',
  created_at timestamptz not null default now()
);

create table if not exists public.collaborations (
  id uuid primary key default gen_random_uuid(),
  designer_slug text references public.designers (slug) on update cascade on delete cascade,
  project text not null,
  date text,
  personality text,
  contribution text,
  significance text,
  personal_or_studio text check (personal_or_studio in ('personal', 'studio', 'unclear')),
  source_ids text[] not null default '{}',
  verification text not null default 'unconfirmed',
  created_at timestamptz not null default now()
);

-- ───────────────────────────── AI research profiles ─────────────────────────────
create table if not exists public.research_profiles (
  id uuid primary key default gen_random_uuid(),
  designer_slug text not null references public.designers (slug) on update cascade on delete cascade,
  subject_name text not null,
  mode text not null check (mode in ('quick', 'detailed', 'academic')),
  model text,
  status text not null default 'ai_researched_draft',
  review_state text not null default 'pending' check (review_state in ('pending', 'approved', 'rejected', 'archived')),
  sections jsonb not null default '[]',
  sources jsonb not null default '[]',
  contradictions jsonb not null default '[]',
  research_gaps text[] not null default '{}',
  citation_report jsonb not null default '{}',
  version int not null default 1,
  researched_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  review_note text
);
create index if not exists profiles_designer_idx on public.research_profiles (designer_slug, researched_at desc);
create index if not exists profiles_review_idx on public.research_profiles (review_state, researched_at desc);

create table if not exists public.research_claims (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.research_profiles (id) on delete cascade,
  section_key text not null,
  claim text not null,
  status text not null,
  source_ids text[] not null default '{}'
);
create index if not exists claims_profile_idx on public.research_claims (profile_id);

create table if not exists public.profile_updates (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.research_profiles (id) on delete cascade,
  designer_slug text,
  action text not null,
  actor uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

-- ───────────────────────────── research jobs ─────────────────────────────
create table if not exists public.research_jobs (
  id uuid primary key default gen_random_uuid(),
  query text not null,
  mode text not null check (mode in ('quick', 'detailed', 'academic')),
  stage text not null default 'queued',
  progress int not null default 0,
  message text,
  candidates jsonb,
  chosen_identity text,
  designer_slug text,
  profile_id uuid references public.research_profiles (id) on delete set null,
  error text,
  attempts int not null default 0,
  scratch jsonb,
  lease_until timestamptz,
  user_id uuid references auth.users (id) on delete set null,
  client_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists jobs_user_idx on public.research_jobs (user_id, created_at desc);
create index if not exists jobs_client_idx on public.research_jobs (client_key, created_at desc);

-- ───────────────────────────── personal workspace ─────────────────────────────
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_type text not null check (target_type in ('designer', 'house', 'collection', 'concept', 'profile', 'note')),
  target_id text not null,
  label text,
  status text check (status in ('to_study', 'studying', 'completed', 'revisit')),
  created_at timestamptz not null default now(),
  unique (user_id, target_type, target_id)
);

create table if not exists public.research_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  target_type text check (target_type in ('designer', 'house', 'collection', 'concept', 'assistant', 'general')),
  target_id text,
  kind text not null default 'note' check (kind in ('note', 'observation', 'assistant_answer')),
  category text check (category in ('construction', 'silhouette', 'textiles', 'styling', 'colour', 'techniques', 'references', 'general')),
  title text,
  body text not null,
  citations jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists notes_user_idx on public.research_notes (user_id, target_type, target_id);

create table if not exists public.research_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.research_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.research_lists (id) on delete cascade,
  target_type text not null,
  target_id text not null,
  added_at timestamptz not null default now(),
  unique (list_id, target_type, target_id)
);

-- ───────────────────────────── usage & settings ─────────────────────────────
create table if not exists public.usage_events (
  id bigserial primary key,
  user_id uuid references auth.users (id) on delete set null,
  client_key text,
  kind text not null, -- research_job | assistant | compare
  model text,
  input_tokens int default 0,
  output_tokens int default 0,
  web_searches int default 0,
  web_fetches int default 0,
  est_cost_usd numeric(10, 4) default 0,
  created_at timestamptz not null default now()
);
create index if not exists usage_user_idx on public.usage_events (user_id, created_at desc);
create index if not exists usage_client_idx on public.usage_events (client_key, created_at desc);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.app_settings (key, value) values
  ('research_limits', '{"daily_per_user": 10, "daily_anonymous": 2, "monthly_budget_usd": 50, "academic_requires_login": true}')
on conflict (key) do nothing;

create table if not exists public.error_log (
  id bigserial primary key,
  scope text not null,
  message text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

-- ═══════════════════════════ Row Level Security ═══════════════════════════
alter table public.users enable row level security;
alter table public.research_sources enable row level security;
alter table public.fashion_houses enable row level security;
alter table public.designers enable row level security;
alter table public.designer_positions enable row level security;
alter table public.career_experiences enable row level security;
alter table public.collections enable row level security;
alter table public.collection_images enable row level security;
alter table public.design_languages enable row level security;
alter table public.designer_design_languages enable row level security;
alter table public.iconic_works enable row level security;
alter table public.collaborations enable row level security;
alter table public.research_profiles enable row level security;
alter table public.research_claims enable row level security;
alter table public.profile_updates enable row level security;
alter table public.research_jobs enable row level security;
alter table public.bookmarks enable row level security;
alter table public.research_notes enable row level security;
alter table public.research_lists enable row level security;
alter table public.research_list_items enable row level security;
alter table public.usage_events enable row level security;
alter table public.app_settings enable row level security;
alter table public.error_log enable row level security;

-- Users: see and edit own row; admins see all.
drop policy if exists users_self_read on public.users;
create policy users_self_read on public.users for select using (id = auth.uid() or public.is_admin());
-- Users may edit their own profile but never change their own role (role changes go through admins).
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$ select role from public.users where id = auth.uid() $$;
drop policy if exists users_self_update on public.users;
create policy users_self_update on public.users for update using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());
drop policy if exists users_admin_all on public.users;
create policy users_admin_all on public.users for all using (public.is_admin()) with check (public.is_admin());

-- Public catalogue: anyone reads published rows; only admins write.
do $$
declare t text;
begin
  foreach t in array array['research_sources','design_languages','designer_design_languages','designer_positions','career_experiences','collection_images','iconic_works','collaborations','research_claims']
  loop
    execute format('drop policy if exists %I_read on public.%I', t, t);
    execute format('drop policy if exists %I_admin on public.%I', t, t);
    execute format('create policy %I_read on public.%I for select using (true)', t, t);
    execute format('create policy %I_admin on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

drop policy if exists designers_read on public.designers;
create policy designers_read on public.designers for select using (status in ('published', 'stub') or public.is_admin());
drop policy if exists designers_admin on public.designers;
create policy designers_admin on public.designers for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists houses_read on public.fashion_houses;
create policy houses_read on public.fashion_houses for select using (status in ('published', 'stub') or public.is_admin());
drop policy if exists houses_admin on public.fashion_houses;
create policy houses_admin on public.fashion_houses for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists collections_read on public.collections;
create policy collections_read on public.collections for select using (status = 'published' or public.is_admin());
drop policy if exists collections_admin on public.collections;
create policy collections_admin on public.collections for all using (public.is_admin()) with check (public.is_admin());

-- AI profiles: readable unless rejected/archived (they are clearly labelled drafts); writes via server or admin.
drop policy if exists profiles_read on public.research_profiles;
create policy profiles_read on public.research_profiles for select using (review_state in ('pending', 'approved') or public.is_admin());
drop policy if exists profiles_admin on public.research_profiles;
create policy profiles_admin on public.research_profiles for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists profile_updates_admin on public.profile_updates;
create policy profile_updates_admin on public.profile_updates for all using (public.is_admin()) with check (public.is_admin());

-- Jobs: owners read their own; server (service role) writes.
drop policy if exists jobs_owner_read on public.research_jobs;
create policy jobs_owner_read on public.research_jobs for select using (user_id = auth.uid() or public.is_admin());

-- Personal workspace: strictly private to the owner.
drop policy if exists bookmarks_owner on public.bookmarks;
create policy bookmarks_owner on public.bookmarks for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists notes_owner on public.research_notes;
create policy notes_owner on public.research_notes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists lists_owner on public.research_lists;
create policy lists_owner on public.research_lists for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists list_items_owner on public.research_list_items;
create policy list_items_owner on public.research_list_items for all
  using (exists (select 1 from public.research_lists l where l.id = list_id and l.user_id = auth.uid()))
  with check (exists (select 1 from public.research_lists l where l.id = list_id and l.user_id = auth.uid()));

-- Usage: owners read their own; admins read all.
drop policy if exists usage_owner_read on public.usage_events;
create policy usage_owner_read on public.usage_events for select using (user_id = auth.uid() or public.is_admin());

-- Settings: anyone can read limits; only admins change them.
drop policy if exists settings_read on public.app_settings;
create policy settings_read on public.app_settings for select using (true);
drop policy if exists settings_admin on public.app_settings;
create policy settings_admin on public.app_settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists error_log_admin on public.error_log;
create policy error_log_admin on public.error_log for select using (public.is_admin());

-- ═══════════════════════════ Storage (licensed images) ═══════════════════════════
insert into storage.buckets (id, name, public) values ('licensed-images', 'licensed-images', true)
on conflict (id) do nothing;
drop policy if exists "licensed images public read" on storage.objects;
create policy "licensed images public read" on storage.objects for select using (bucket_id = 'licensed-images');
drop policy if exists "licensed images admin write" on storage.objects;
create policy "licensed images admin write" on storage.objects for insert with check (bucket_id = 'licensed-images' and public.is_admin());
drop policy if exists "licensed images admin update" on storage.objects;
create policy "licensed images admin update" on storage.objects for update using (bucket_id = 'licensed-images' and public.is_admin());
drop policy if exists "licensed images admin delete" on storage.objects;
create policy "licensed images admin delete" on storage.objects for delete using (bucket_id = 'licensed-images' and public.is_admin());
