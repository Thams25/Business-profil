-- Vercel Neon (PostgreSQL) schema for Kerala Local Business Mini-Website & Lead Engine
-- Safe to run multiple times in the Neon SQL Editor (Vercel -> Storage -> Neon -> SQL Editor).

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  phone text not null default '',
  name text not null default 'Business Owner',
  password_hash text not null,
  role text not null default 'owner' check (role in ('owner', 'admin')),
  email_verified boolean not null default false,
  email_verify_token_hash text,
  email_verify_expires_at timestamptz,
  mfa_enabled boolean not null default false,
  mfa_secret_enc text,
  mfa_backup_hashes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Additive upgrade statements for existing Neon databases (run one line at a time in Vercel Query Editor):
-- alter table public.users add column if not exists email_verified boolean not null default false;
-- alter table public.users add column if not exists email_verify_token_hash text;
-- alter table public.users add column if not exists email_verify_expires_at timestamptz;
-- alter table public.users add column if not exists mfa_enabled boolean not null default false;
-- alter table public.users add column if not exists mfa_secret_enc text;
-- alter table public.users add column if not exists mfa_backup_hashes jsonb not null default '[]'::jsonb;

create index if not exists idx_users_email on public.users(lower(email));

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  slug text not null unique,
  short_code text not null unique,
  template_id text not null check (template_id in ('clinic', 'service_msme', 'retail_cafe_salon')),
  default_lang text not null default 'en' check (default_lang in ('en', 'ml')),
  name_en text not null,
  name_ml text not null default '',
  tagline_en text not null default '',
  tagline_ml text not null default '',
  about_en text not null default '',
  about_ml text not null default '',
  category text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  email text not null default '',
  instagram_url text not null default '',
  catalog_url text not null default '',
  address_en text not null default '',
  address_ml text not null default '',
  maps_url text not null default '',
  google_review_url text not null default '',
  logo_url text not null default '',
  cover_url text not null default '',
  upi_id text not null default '',
  upi_qr_url text not null default '',
  hours jsonb not null default '{}'::jsonb,
  hours_note_en text not null default '',
  hours_note_ml text not null default '',
  template_config jsonb not null default '{}'::jsonb,
  theme_color text not null default '#0f766e',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_businesses_owner on public.businesses(owner_id);
create index if not exists idx_businesses_slug on public.businesses(lower(slug));
create index if not exists idx_businesses_short_code on public.businesses(lower(short_code));

create table if not exists public.qr_codes (
  short_code text primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  target_type text not null default 'profile' check (target_type in ('profile', 'review')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name_en text not null,
  name_ml text not null default '',
  description_en text not null default '',
  description_ml text not null default '',
  price_inr integer check (price_inr is null or price_inr >= 0),
  ask_for_quote boolean not null default false,
  image_url text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create index if not exists idx_services_business on public.services(business_id, sort_order);

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  image_url text not null,
  caption_en text not null default '',
  caption_ml text not null default '',
  tag text not null default '',
  sort_order integer not null default 0
);

create index if not exists idx_gallery_business on public.gallery_photos(business_id, sort_order);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_name text not null,
  customer_phone text not null,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null default '',
  preferred_slot text not null default '',
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'won', 'lost')),
  notes text not null default '',
  source text not null default 'web' check (source in ('web', 'qr', 'whatsapp_quote', 'appointment', 'offer')),
  created_at timestamptz not null default now()
);

create index if not exists idx_enquiries_business on public.enquiries(business_id, created_at desc);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  event_type text not null check (event_type in (
    'page_view', 'qr_scan', 'call_tap', 'whatsapp_tap',
    'map_tap', 'review_tap', 'instagram_tap', 'catalog_tap',
    'upi_view', 'enquiry_submit'
  )),
  source text not null default 'web',
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_business on public.analytics_events(business_id, created_at desc);
