-- Supabase / PostgreSQL production schema for Kerala Local Business Mini-Website & Lead Engine
-- Supports 3 composable templates: clinic | service_msme | retail_cafe_salon

create extension if not exists "pgcrypto";

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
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
create index if not exists idx_businesses_slug on public.businesses(slug);
create index if not exists idx_businesses_short_code on public.businesses(short_code);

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

-- Row Level Security (RLS)
alter table public.businesses enable row level security;
alter table public.qr_codes enable row level security;
alter table public.services enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.enquiries enable row level security;
alter table public.analytics_events enable row level security;

-- Public read policies for published profiles
create policy "Public read published businesses"
  on public.businesses for select using (is_published = true or auth.uid() = owner_id);

create policy "Owners manage own businesses"
  on public.businesses for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "Public read active services"
  on public.services for select using (
    exists (
      select 1 from public.businesses b
      where b.id = services.business_id and (b.is_published = true or b.owner_id = auth.uid())
    )
  );

create policy "Owners manage own services"
  on public.services for all using (
    exists (select 1 from public.businesses b where b.id = services.business_id and b.owner_id = auth.uid())
  );

create policy "Public read gallery"
  on public.gallery_photos for select using (
    exists (
      select 1 from public.businesses b
      where b.id = gallery_photos.business_id and (b.is_published = true or b.owner_id = auth.uid())
    )
  );

create policy "Owners manage own gallery"
  on public.gallery_photos for all using (
    exists (select 1 from public.businesses b where b.id = gallery_photos.business_id and b.owner_id = auth.uid())
  );

create policy "Public read active qr codes"
  on public.qr_codes for select using (is_active = true);

create policy "Public insert enquiries"
  on public.enquiries for insert with check (
    exists (select 1 from public.businesses b where b.id = enquiries.business_id and b.is_published = true)
  );

create policy "Owners manage own enquiries"
  on public.enquiries for select using (
    exists (select 1 from public.businesses b where b.id = enquiries.business_id and b.owner_id = auth.uid())
  );

create policy "Owners update own enquiries"
  on public.enquiries for update using (
    exists (select 1 from public.businesses b where b.id = enquiries.business_id and b.owner_id = auth.uid())
  );

create policy "Public insert analytics events"
  on public.analytics_events for insert with check (true);

create policy "Owners read own analytics"
  on public.analytics_events for select using (
    exists (select 1 from public.businesses b where b.id = analytics_events.business_id and b.owner_id = auth.uid())
  );

-- Storage bucket note:
-- Create a public bucket named `profile-assets` for compressed WebP logos, covers, portfolio & UPI QR images.
