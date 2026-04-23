-- ============================================================
-- LØFTE Stock Tracker v1 — Supabase Schema
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- Enums
create type event_type as enum ('intake', 'sale', 'transfer', 'adjustment');
create type sales_channel as enum ('tiktok', 'shopee', 'website');

-- Products
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Variants
create table variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  name text not null,
  sku text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (sku)
);

-- Holders (seeded, not user-created)
create table holders (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role_description text not null default ''
);

-- Live inventory state
create table inventory (
  id uuid primary key default gen_random_uuid(),
  holder_id uuid not null references holders(id) on delete cascade,
  variant_id uuid not null references variants(id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  unique (holder_id, variant_id)
);

-- Immutable audit log
create table stock_events (
  id uuid primary key default gen_random_uuid(),
  event_type event_type not null,
  variant_id uuid not null references variants(id),
  from_holder_id uuid references holders(id),
  to_holder_id uuid references holders(id),
  quantity integer not null check (quantity > 0),
  channel sales_channel,
  notes text,
  created_at timestamptz not null default now()
);

-- Settings key-value store
create table settings (
  key text primary key,
  value jsonb not null
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table products enable row level security;
alter table variants enable row level security;
alter table holders enable row level security;
alter table inventory enable row level security;
alter table stock_events enable row level security;
alter table settings enable row level security;

-- Allow all operations for authenticated users only
create policy "authenticated users full access" on products for all to authenticated using (true) with check (true);
create policy "authenticated users full access" on variants for all to authenticated using (true) with check (true);
create policy "authenticated users full access" on holders for all to authenticated using (true) with check (true);
create policy "authenticated users full access" on inventory for all to authenticated using (true) with check (true);
create policy "authenticated users full access" on stock_events for all to authenticated using (true) with check (true);
create policy "authenticated users full access" on settings for all to authenticated using (true) with check (true);

-- ============================================================
-- Seed Data
-- ============================================================

-- Holders
insert into holders (name, role_description) values
  ('Person A', 'Physical collection — Website orders'),
  ('Person B', 'SingPost Dropbox / Website delivery fulfilment'),
  ('Person C', 'TikTok and Shopee fulfilment');

-- Products & Variants
insert into products (id, name) values
  ('11111111-0000-0000-0000-000000000001', 'Precision Plates'),
  ('11111111-0000-0000-0000-000000000002', 'Hybrid Tactical Backpack'),
  ('11111111-0000-0000-0000-000000000003', 'Lifting Straps'),
  ('11111111-0000-0000-0000-000000000004', 'Toxic Spill Velcro Patch'),
  ('11111111-0000-0000-0000-000000000005', 'Yoga / Exercise Mat');

insert into variants (product_id, name, sku) values
  ('11111111-0000-0000-0000-000000000001', 'Variant A', 'PLATES-A'),
  ('11111111-0000-0000-0000-000000000001', 'Variant B', 'PLATES-B'),
  ('11111111-0000-0000-0000-000000000002', 'Variant A', 'BAG-A'),
  ('11111111-0000-0000-0000-000000000002', 'Variant B', 'BAG-B'),
  ('11111111-0000-0000-0000-000000000003', 'Standard', 'STRAPS-1'),
  ('11111111-0000-0000-0000-000000000004', 'Standard', 'PATCH-1'),
  ('11111111-0000-0000-0000-000000000005', 'Standard', 'MAT-1');

-- Initialise inventory rows at 0 for all holder × variant combos
insert into inventory (holder_id, variant_id, quantity)
select h.id, v.id, 0
from holders h cross join variants v;

-- Settings
insert into settings (key, value) values
  ('low_stock_threshold', '5'::jsonb),
  ('default_allocations', '{"a": 0.10, "b": 0.20, "c": 0.70}'::jsonb);
