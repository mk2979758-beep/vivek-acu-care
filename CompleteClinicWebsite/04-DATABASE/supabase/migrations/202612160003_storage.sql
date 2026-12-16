-- ============================================================================
-- Migration 003: Supabase Storage bucket and policies for clinic media
-- Images: JPG, PNG, WebP, GIF (keep images within 10 MB in the admin panel)
-- Videos: MP4, WebM (up to 50 MB on the Supabase free plan by default)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'clinic-media',
  'clinic-media',
  true,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Anyone may view files because the bucket is public.
drop policy if exists "Public can view clinic media" on storage.objects;
create policy "Public can view clinic media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'clinic-media');

-- Only active administrators can write directly to the bucket.
drop policy if exists "Admins can upload clinic media" on storage.objects;
create policy "Admins can upload clinic media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'clinic-media' and public.is_admin());

drop policy if exists "Admins can update clinic media" on storage.objects;
create policy "Admins can update clinic media"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'clinic-media' and public.is_admin())
  with check (bucket_id = 'clinic-media' and public.is_admin());

drop policy if exists "Admins can delete clinic media" on storage.objects;
create policy "Admins can delete clinic media"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'clinic-media' and public.is_admin());
