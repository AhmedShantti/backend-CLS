-- ============================================================================
-- Migration: 0001_init
-- Foundation schema for the e-commerce platform.
--
-- Creates: categories, products, the shared updated_at trigger, indexes,
-- foreign keys, and Row Level Security policies.
--
-- Design notes for future features (cart, orders, etc.):
--   * Every table uses a uuid primary key (gen_random_uuid) so rows can be
--     referenced across services without leaking sequential ids.
--   * The set_updated_at() trigger function is generic and reused by every
--     table that has an updated_at column — new tables just attach the trigger.
--   * RLS is enabled everywhere. Public read access is granted for the storefront;
--     writes are restricted to authenticated users. When you add roles/admins,
--     tighten the write policies rather than re-architecting.
-- ============================================================================

-- Required for gen_random_uuid().
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- Shared trigger function: keeps updated_at in sync on every UPDATE.
-- Reused by all tables — define once.
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- categories
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null,
  description text,
  image       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint categories_name_not_empty check (char_length(trim(name)) > 0),
  constraint categories_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

-- Slug is the public-facing identifier — it must be unique.
create unique index if not exists categories_slug_key on public.categories (slug);
-- Case-insensitive uniqueness on name to prevent "Shoes" vs "shoes" duplicates.
create unique index if not exists categories_name_lower_key on public.categories (lower(name));
-- Sort the listing by newest first cheaply.
create index if not exists categories_created_at_idx on public.categories (created_at desc);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- products
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null,
  description text,
  price       numeric(12, 2) not null default 0,
  stock       integer not null default 0,
  category_id uuid,
  images      text[] not null default '{}',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint products_name_not_empty check (char_length(trim(name)) > 0),
  constraint products_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint products_price_non_negative check (price >= 0),
  constraint products_stock_non_negative check (stock >= 0),

  -- Deleting a category sets its products' category_id to NULL rather than
  -- cascading the delete, so products are never silently destroyed.
  constraint products_category_id_fkey
    foreign key (category_id)
    references public.categories (id)
    on delete set null
    on update cascade
);

create unique index if not exists products_slug_key on public.products (slug);
-- Foreign-key lookups (e.g. "all products in category X") and joins.
create index if not exists products_category_id_idx on public.products (category_id);
-- Storefront listing filters on is_active and sorts by newest.
create index if not exists products_is_active_idx on public.products (is_active);
create index if not exists products_created_at_idx on public.products (created_at desc);
-- Search-ready: trigram index for fast ILIKE '%term%' on name.
create extension if not exists "pg_trgm";
create index if not exists products_name_trgm_idx
  on public.products using gin (name gin_trgm_ops);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;

-- Public storefront read access.
drop policy if exists "categories_select_public" on public.categories;
create policy "categories_select_public"
  on public.categories for select
  using (true);

drop policy if exists "products_select_public" on public.products;
create policy "products_select_public"
  on public.products for select
  using (true);

-- Writes require an authenticated session. Tighten to an admin role later by
-- replacing `auth.role() = 'authenticated'` with a role/claim check.
drop policy if exists "categories_write_authenticated" on public.categories;
create policy "categories_write_authenticated"
  on public.categories for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "products_write_authenticated" on public.products;
create policy "products_write_authenticated"
  on public.products for all
  to authenticated
  using (true)
  with check (true);
