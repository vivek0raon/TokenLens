-- Run this in your Supabase SQL Editor before deploying to Vercel
create table if not exists public.tokenlens_reports (
  id text primary key,
  created_at timestamptz not null default now(),
  email text not null,
  company_name text,
  role text,
  spend_band text,
  price_drop_alert_only boolean not null default false,
  current_monthly_spend numeric not null,
  optimised_monthly_spend numeric not null,
  annual_savings numeric not null,
  workload_lines jsonb not null,
  optimization_summary jsonb not null
);

-- Enable Row Level Security; server uses SUPABASE_SERVICE_ROLE_KEY
alter table public.tokenlens_reports enable row level security;
