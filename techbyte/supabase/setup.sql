-- TechByte shared brain. Run once in the Supabase SQL editor.
-- Visitors can ADD a wording they confirmed ("Yes, remember that"). Nobody can read the raw rows.
-- Jarvis only reads the public view, which lists a wording once at least two different visitors confirmed it.

create table if not exists public.wordings (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  text text not null check (char_length(text) between 3 and 160),
  intent text not null check (intent in ('add','better','budget','build','bye','capability','cheaper','compare','compat','files','identity','info','price','summary','trouble','use','where','why')),
  visitor text not null check (visitor ~ '^[a-f0-9]{16,40}$'),
  -- the same person confirming the same wording twice counts once
  unique (visitor, text, intent)
);

alter table public.wordings enable row level security;

drop policy if exists "visitors can add a wording" on public.wordings;
create policy "visitors can add a wording" on public.wordings
  for insert to anon
  with check (text !~* '(@|https?://|www\.|[0-9]{7,})');

-- no select, update, or delete policy: raw rows stay private and cannot be changed by visitors
revoke all on public.wordings from anon, authenticated;
grant insert (text, intent, visitor) on public.wordings to anon;

create or replace view public.shared_wordings as
  select w.text, w.intent, w.confirmations
  from (
    select lower(trim(text)) as text, intent, count(distinct visitor) as confirmations,
           rank() over (partition by lower(trim(text)) order by count(distinct visitor) desc) as r
    from public.wordings
    group by lower(trim(text)), intent
  ) w
  where w.confirmations >= 2 and w.r = 1
  order by w.confirmations desc
  limit 2000;

grant select on public.shared_wordings to anon;

-- Privacy-friendly visit counter: one row per page view, holding only the page name and the time.
-- No cookies, no IP address, no visitor id. Anyone can read the daily totals (they are shown on the Site stats page).
create table if not exists public.visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  page text not null check (page in ('home','jarvis','picker','check','summary','stores','game','stats'))
);
alter table public.visits enable row level security;
drop policy if exists "visitors can count a page view" on public.visits;
create policy "visitors can count a page view" on public.visits for insert to anon with check (true);
revoke all on public.visits from anon, authenticated;
grant insert (page) on public.visits to anon;

create or replace view public.visits_daily as
  select (created_at at time zone 'America/Chicago')::date as day, page, count(*)::int as views
  from public.visits
  where created_at > now() - interval '120 days'
  group by 1, 2
  order by 1 desc, 2;
grant select on public.visits_daily to anon;
