# 04-DATABASE — Supabase setup

This folder contains the complete PostgreSQL schema, Row Level Security, storage policies, seed content and first-admin script for **Vivek Acupressure & Natural Health Care**.

## Files

| File | Purpose |
| --- | --- |
| `supabase/migrations/202612160001_initial_schema.sql` | All 13 tables, checks, foreign keys, indexes and `updated_at` triggers |
| `supabase/migrations/202612160002_rls.sql` | Row Level Security for public read and admin write access |
| `supabase/migrations/202612160003_storage.sql` | `clinic-media` bucket and storage policies |
| `supabase/migrations/202612160004_seed_content.sql` | Initial clinic content supplied by the clinic |
| `create_first_admin.sql` | Template to link the first Supabase Auth user to an admin profile |

## Option A — Supabase SQL Editor (easiest)

1. Create a project at <https://supabase.com>.
2. Open **SQL Editor → New query**.
3. Run each migration in order:
   1. `202612160001_initial_schema.sql`
   2. `202612160002_rls.sql`
   3. `202612160003_storage.sql`
   4. `202612160004_seed_content.sql`
4. Check **Storage** and confirm the `clinic-media` bucket exists and is public.
5. Create the first administrator using `create_first_admin.sql`.

Each migration is safe to run again except policy creation, which drops and recreates its own policies.

## Option B — Supabase CLI

```bash
npm install -g supabase
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

Then run the seed and first-admin SQL from the SQL Editor. The seed is not overwritten by later admin edits.

## Tables

- `site_settings`, `hero_content`, `clinic_information`, `contact_details`, `footer_content` — single-row content (`id = 1`)
- `specialists`
- `clinic_branches` and `clinic_timings` (one row per weekday, `0 = Sunday` … `6 = Saturday`)
- `special_medicines`
- `happy_patients`
- `notifications`
- `media_library`
- `admin_profiles` (linked to `auth.users`)

## Security notes

- RLS is enabled on all 13 tables.
- Public read access is limited to published content. Patient stories also require `consent_confirmed = true`. Notifications also require the current time to be between `start_date` and `end_date`.
- Only active rows in `admin_profiles` (`is_active = true`) can write content.
- The backend uses the Supabase service-role key. Keep it on Render only. Never put it in either frontend.
- Storage uploads are limited to JPG, PNG, WebP, GIF, MP4 and WebM. The bucket limit is 50 MB per file; the backend enforces 10 MB for images and 50 MB for videos by default.

## First administrator

1. In **Authentication → Users → Add user → Create new user**, enter the email and a strong password. Keep **Auto Confirm User** on.
2. Copy the new user's UUID.
3. Open `create_first_admin.sql`, replace `PASTE-AUTH-USER-UUID-HERE` and `admin@example.com`, and run it.
4. Sign in through the Admin Panel. The API rejects any Supabase user that does not have an active `admin_profiles` row.

Do not create admin users by inserting directly into `auth.users`. Use Supabase Auth so passwords are hashed and sessions work correctly.

## Backups

Use **Database → Backups** in Supabase (daily backups are available on paid plans) or run `pg_dump` with the database connection string. Media files are in Storage; include the `clinic-media` bucket in any export.
