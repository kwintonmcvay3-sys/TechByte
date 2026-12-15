-- TechByte shared brain. Run once in the Supabase SQL editor.
-- Visitors can ADD a wording they confirmed ("Yes, remember that"). Nobody can read the raw rows.
-- Tekvix only reads the public view, which lists a wording once at least two different visitors confirmed it.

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
-- No cookies, no IP address, no visitor id. Visitors can only ADD a page view.
-- Only the owner can READ the numbers (the admin page): their confirmed email, AND a session that was signed in
-- with the password. A session from an emailed code or link ("otp"/"magiclink" in the token's amr claim) can only
-- set the password; it cannot read anything.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u
                 where u.id = auth.uid() and lower(u.email) = 'kwinton.mcvay3@gmail.com' and u.email_confirmed_at is not null)
     and exists (select 1 from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) m
                 where m ->> 'method' = 'password')
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.visits (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  page text not null
);
alter table public.visits drop constraint if exists visits_page_check;
alter table public.visits add constraint visits_page_check
  check (page in ('home','tekvix','picker','check','summary','stores','game','services','stats','admin'));
alter table public.visits enable row level security;
drop policy if exists "visitors can count a page view" on public.visits;
create policy "visitors can count a page view" on public.visits for insert to anon with check (true);
drop policy if exists "owner can read visits" on public.visits;
create policy "owner can read visits" on public.visits for select to authenticated using (public.is_admin());
revoke all on public.visits from anon, authenticated;
grant insert (page) on public.visits to anon;
grant select on public.visits to authenticated;

drop view if exists public.visits_daily;
create view public.visits_daily with (security_invoker = true) as
  select (created_at at time zone 'America/Chicago')::date as day, page, count(*)::int as views
  from public.visits
  where created_at > now() - interval '120 days'
  group by 1, 2
  order by 1 desc, 2;
revoke all on public.visits_daily from anon, authenticated;
grant select on public.visits_daily to authenticated;

-- What people do: a build planned by Tekvix, a quote saved or printed. Only the kind and the time.
create table if not exists public.events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('build_planned','quote_saved','quote_printed','request_sent'))
);
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check check (kind in ('build_planned','quote_saved','quote_printed','request_sent'));
alter table public.events enable row level security;
drop policy if exists "visitors can count an event" on public.events;
create policy "visitors can count an event" on public.events for insert to anon with check (true);
drop policy if exists "owner can read events" on public.events;
create policy "owner can read events" on public.events for select to authenticated using (public.is_admin());
revoke all on public.events from anon, authenticated;
grant insert (kind) on public.events to anon;
grant select on public.events to authenticated;

drop view if exists public.events_daily;
create view public.events_daily with (security_invoker = true) as
  select (created_at at time zone 'America/Chicago')::date as day, kind, count(*)::int as n
  from public.events
  where created_at > now() - interval '120 days'
  group by 1, 2
  order by 1 desc, 2;
revoke all on public.events_daily from anon, authenticated;
grant select on public.events_daily to authenticated;

-- Service requests (build plan orders and repair-shop pilots). Visitors can only send one; only the owner reads them.
create table if not exists public.requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  offer text not null check (offer in ('build_plan','build_plan_call','shop_pilot')),
  name text not null check (char_length(name) between 1 and 80),
  email text not null check (char_length(email) <= 120 and email ~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'),
  phone text check (phone is null or char_length(phone) <= 30),
  budget int check (budget is null or budget between 100 and 20000),
  use_case text check (use_case is null or char_length(use_case) <= 80),
  shop text check (shop is null or char_length(shop) <= 100),
  city text check (city is null or char_length(city) <= 60),
  notes text check (notes is null or char_length(notes) <= 600)
);
alter table public.requests enable row level security;
drop policy if exists "visitors can send a request" on public.requests;
create policy "visitors can send a request" on public.requests for insert to anon with check (true);
drop policy if exists "owner can read requests" on public.requests;
create policy "owner can read requests" on public.requests for select to authenticated using (public.is_admin());
revoke all on public.requests from anon, authenticated;
grant insert (offer, name, email, phone, budget, use_case, shop, city, notes) on public.requests to anon;
grant select on public.requests to authenticated;
