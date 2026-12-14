-- Run in Supabase SQL Editor if creating a fresh table (skip if your existing mayon_duas table is already set up)
create table if not exists public.mayon_duas (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  family_name text not null,
  dua text not null,
  created_at timestamptz not null default now()
);

alter table public.mayon_duas enable row level security;

create policy "Allow public read" on public.mayon_duas
  for select using (true);

create policy "Allow public insert" on public.mayon_duas
  for insert with check (true);

create policy "Allow delete" on public.mayon_duas
  for delete using (true);
