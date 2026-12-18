-- Meterline LLM Cost Optimizer — Supabase schema (Day 4)
-- Run once in the Supabase SQL editor. The app talks to these tables
-- with the service-role key from server-side route handlers only
-- (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in Vercel env). RLS is on
-- with no public policies, so the anon key can read/write nothing —
-- leads are never readable from the client.

create table if not exists public.leads (
  id text primary key,
  email text not null,
  company text,
  role text,
  spend_band text,
  report_id text not null,
  monthly_savings numeric not null default 0,
  annual_savings numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id text primary key,
  lines jsonb not null,
  report jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.daily_usage (
  day date primary key,
  calls integer not null default 0,
  spend_usd numeric not null default 0
);

alter table public.leads enable row level security;
alter table public.reports enable row level security;
alter table public.daily_usage enable row level security;
-- No policies on purpose: service-role access only.

-- Atomic daily-cap increment (the $5/day LLM spend cap counter).
create or replace function public.increment_daily_usage(p_day date, p_spend numeric)
returns table (calls integer, spend_usd numeric)
language sql
as $$
  insert into public.daily_usage (day, calls, spend_usd)
  values (p_day, 1, p_spend)
  on conflict (day) do update
    set calls = public.daily_usage.calls + 1,
        spend_usd = public.daily_usage.spend_usd + excluded.spend_usd
  returning public.daily_usage.calls, public.daily_usage.spend_usd;
$$;
