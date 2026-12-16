-- ============================================================================
-- Vivek Acupressure & Natural Health Care
-- Migration 001: tables, constraints, relationships and indexes
-- Target: Supabase PostgreSQL (auth.users and storage schema are provided)
-- ============================================================================

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin profiles (linked to Supabase Auth users)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'admin' check (role in ('admin', 'editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Singleton content tables (one row, id = 1)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id smallint primary key default 1 check (id = 1),
  clinic_name text not null default '',
  clinic_name_hi text not null default '',
  location_line text not null default '',
  logo_url text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.hero_content (
  id smallint primary key default 1 check (id = 1),
  headline text not null default '',
  description text not null default '',
  image_url text not null default '',
  primary_cta_label text not null default '',
  primary_cta_url text not null default '',
  secondary_cta_label text not null default '',
  secondary_cta_url text not null default '',
  stats jsonb not null default '[]'::jsonb,
  focus_title text not null default '',
  focus_description text not null default '',
  focus_areas jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  constraint hero_stats_is_array check (jsonb_typeof(stats) = 'array'),
  constraint hero_focus_areas_is_array check (jsonb_typeof(focus_areas) = 'array')
);

create table if not exists public.clinic_information (
  id smallint primary key default 1 check (id = 1),
  heading text not null default '',
  introduction text not null default '',
  therapy_heading text not null default '',
  therapy_description text not null default '',
  therapy_image_url text not null default '',
  clinic_details text not null default '',
  image_url text not null default '',
  image_caption text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_details (
  id smallint primary key default 1 check (id = 1),
  phones jsonb not null default '[]'::jsonb,
  address text not null default '',
  maps_url text not null default '',
  email text not null default '',
  updated_at timestamptz not null default now(),
  constraint contact_phones_is_array check (jsonb_typeof(phones) = 'array')
);

create table if not exists public.footer_content (
  id smallint primary key default 1 check (id = 1),
  description text not null default '',
  links jsonb not null default '[]'::jsonb,
  copyright_text text not null default '',
  updated_at timestamptz not null default now(),
  constraint footer_links_is_array check (jsonb_typeof(links) = 'array')
);

-- ---------------------------------------------------------------------------
-- Specialists
-- ---------------------------------------------------------------------------
create table if not exists public.specialists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  qualification text not null default '',
  specialization text not null,
  experience text not null default '',
  description text not null default '',
  photo_url text not null default '',
  status text not null default 'hidden' check (status in ('published', 'hidden')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Clinic branches and weekly timings
-- ---------------------------------------------------------------------------
create table if not exists public.clinic_branches (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  phone text not null default '',
  maps_url text not null default '',
  description text not null default '',
  image_url text not null default '',
  hours_note text not null default '',
  temporarily_closed boolean not null default false,
  temporary_closure_note text not null default '',
  closure_until timestamptz,
  status text not null default 'hidden' check (status in ('published', 'hidden')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clinic_timings (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.clinic_branches(id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  is_closed boolean not null default false,
  opens_at time without time zone,
  closes_at time without time zone,
  notes text not null default '',
  constraint clinic_timings_branch_day_unique unique (branch_id, day_of_week),
  constraint clinic_timings_hours_check check (
    is_closed
    or (opens_at is not null and closes_at is not null and closes_at > opens_at)
    or (opens_at is null and closes_at is null and length(btrim(notes)) >= 2)
  )
);

-- ---------------------------------------------------------------------------
-- Special medicines (clinic-approved information only)
-- ---------------------------------------------------------------------------
create table if not exists public.special_medicines (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  image_url text not null default '',
  description text not null,
  intended_use text not null,
  patient_information text not null,
  how_to_take text not null,
  when_to_take text not null,
  precautions text not null,
  status text not null default 'hidden' check (status in ('published', 'hidden')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Happy Patients (video testimonials; consent required before publishing)
-- ---------------------------------------------------------------------------
create table if not exists public.happy_patients (
  id uuid primary key default gen_random_uuid(),
  patient_label text not null,
  is_anonymous boolean not null default false,
  review_title text not null,
  review_description text not null,
  video_url text not null,
  thumbnail_url text not null default '',
  review_date date,
  consent_confirmed boolean not null default false,
  status text not null default 'hidden' check (status in ('published', 'hidden')),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint happy_patients_publish_requires_consent check (status <> 'published' or consent_confirmed = true)
);

-- ---------------------------------------------------------------------------
-- Notifications (scheduled; public API hides expired items automatically)
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  image_url text not null default '',
  start_date timestamptz not null,
  end_date timestamptz,
  status text not null default 'hidden' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notifications_date_order check (end_date is null or end_date > start_date)
);

-- ---------------------------------------------------------------------------
-- Media library (file metadata for Supabase Storage objects)
-- ---------------------------------------------------------------------------
create table if not exists public.media_library (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  storage_path text not null unique,
  public_url text not null,
  file_type text not null check (file_type in ('image', 'video')),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  alt_text text not null default '',
  created_by uuid references public.admin_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists specialists_status_sort_idx on public.specialists (status, sort_order);
create index if not exists clinic_branches_status_sort_idx on public.clinic_branches (status, sort_order);
create index if not exists clinic_timings_branch_idx on public.clinic_timings (branch_id);
create index if not exists special_medicines_status_sort_idx on public.special_medicines (status, sort_order);
create index if not exists happy_patients_status_sort_idx on public.happy_patients (status, sort_order);
create index if not exists notifications_publication_idx on public.notifications (status, start_date, end_date);
create index if not exists media_library_created_idx on public.media_library (created_at desc);
create index if not exists media_library_type_idx on public.media_library (file_type);
create index if not exists admin_profiles_active_idx on public.admin_profiles (is_active, role);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'admin_profiles', 'site_settings', 'hero_content', 'clinic_information',
    'contact_details', 'footer_content', 'specialists', 'clinic_branches',
    'special_medicines', 'happy_patients', 'notifications'
  ]
  loop
    execute format('drop trigger if exists set_%1$s_updated_at on public.%1$I', table_name);
    execute format(
      'create trigger set_%1$s_updated_at before update on public.%1$I for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;
