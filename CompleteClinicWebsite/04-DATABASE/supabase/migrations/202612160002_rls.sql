-- ============================================================================
-- Migration 002: Row Level Security
-- Public visitors can read only published / active content.
-- Only active admin_profiles can modify content.
-- The backend uses the service-role key, which bypasses RLS; these policies
-- protect direct database access with the anon or user token as well.
-- ============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles
    where id = auth.uid()
      and is_active = true
      and role in ('admin', 'editor')
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Enable RLS on every table.
alter table public.admin_profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.hero_content enable row level security;
alter table public.clinic_information enable row level security;
alter table public.contact_details enable row level security;
alter table public.footer_content enable row level security;
alter table public.specialists enable row level security;
alter table public.clinic_branches enable row level security;
alter table public.clinic_timings enable row level security;
alter table public.special_medicines enable row level security;
alter table public.happy_patients enable row level security;
alter table public.notifications enable row level security;
alter table public.media_library enable row level security;

-- ---------------------------------------------------------------------------
-- Admin profiles: admins can read/manage profiles; a user can read their own.
-- ---------------------------------------------------------------------------
drop policy if exists "Admins can read admin profiles" on public.admin_profiles;
create policy "Admins can read admin profiles"
  on public.admin_profiles for select
  to authenticated
  using (public.is_admin() or id = auth.uid());

drop policy if exists "Admins can manage admin profiles" on public.admin_profiles;
create policy "Admins can manage admin profiles"
  on public.admin_profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Singleton informational tables: public read, admin write.
-- ---------------------------------------------------------------------------
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'site_settings', 'hero_content', 'clinic_information', 'contact_details', 'footer_content'
  ]
  loop
    execute format('drop policy if exists "Public can read %1$s" on public.%1$I', table_name);
    execute format(
      'create policy "Public can read %1$s" on public.%1$I for select to anon, authenticated using (true)',
      table_name
    );
    execute format('drop policy if exists "Admins can manage %1$s" on public.%1$I', table_name);
    execute format(
      'create policy "Admins can manage %1$s" on public.%1$I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      table_name
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Specialists: published rows only for the public.
-- ---------------------------------------------------------------------------
drop policy if exists "Public can read published specialists" on public.specialists;
create policy "Public can read published specialists"
  on public.specialists for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Admins can manage specialists" on public.specialists;
create policy "Admins can manage specialists"
  on public.specialists for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Branches: published branches only for the public.
-- ---------------------------------------------------------------------------
drop policy if exists "Public can read published clinic branches" on public.clinic_branches;
create policy "Public can read published clinic branches"
  on public.clinic_branches for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Admins can manage clinic branches" on public.clinic_branches;
create policy "Admins can manage clinic branches"
  on public.clinic_branches for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Timings are public only when the parent branch is published.
drop policy if exists "Public can read timings of published branches" on public.clinic_timings;
create policy "Public can read timings of published branches"
  on public.clinic_timings for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.clinic_branches b
      where b.id = clinic_timings.branch_id and b.status = 'published'
    )
  );

drop policy if exists "Admins can manage clinic timings" on public.clinic_timings;
create policy "Admins can manage clinic timings"
  on public.clinic_timings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Special medicines: published rows only.
-- ---------------------------------------------------------------------------
drop policy if exists "Public can read published medicines" on public.special_medicines;
create policy "Public can read published medicines"
  on public.special_medicines for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Admins can manage medicines" on public.special_medicines;
create policy "Admins can manage medicines"
  on public.special_medicines for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Happy Patients: published rows with patient consent only.
-- ---------------------------------------------------------------------------
drop policy if exists "Public can read consented patient stories" on public.happy_patients;
create policy "Public can read consented patient stories"
  on public.happy_patients for select
  to anon, authenticated
  using (status = 'published' and consent_confirmed = true);

drop policy if exists "Admins can manage happy patients" on public.happy_patients;
create policy "Admins can manage happy patients"
  on public.happy_patients for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Notifications: published and currently active only.
-- ---------------------------------------------------------------------------
drop policy if exists "Public can read active notifications" on public.notifications;
create policy "Public can read active notifications"
  on public.notifications for select
  to anon, authenticated
  using (
    status = 'published'
    and start_date <= now()
    and (end_date is null or end_date >= now())
  );

drop policy if exists "Admins can manage notifications" on public.notifications;
create policy "Admins can manage notifications"
  on public.notifications for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Media library: admin-only metadata.
-- ---------------------------------------------------------------------------
drop policy if exists "Admins can manage media library" on public.media_library;
create policy "Admins can manage media library"
  on public.media_library for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
