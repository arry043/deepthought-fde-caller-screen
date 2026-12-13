-- DeepThought FDE caller screen — Supabase schema
-- Run in Supabase SQL editor. Backend uses the service-role key (server only),
-- so RLS stays ON with no public policies: anon/authenticated get nothing.
create extension if not exists pgcrypto;
create table if not exists public.calls (
  id uuid primary key default gen_random_uuid(),
  prospect_name text not null check (char_length(prospect_name) between 1 and 120),
  company text not null check (char_length(company) between 1 and 160),
  phone text not null default '',
  industry text not null default '',
  caller_name text not null default '',
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  stage_entries jsonb not null default '[]'::jsonb,
  final_outcome text,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists calls_created_at_idx on public.calls (created_at desc);
create index if not exists calls_status_idx on public.calls (status);
alter table public.calls enable row level security;
-- No policies on purpose: only the backend (service role) can read/write.
