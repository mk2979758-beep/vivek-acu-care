# Deployment Guide — Vivek Acupressure & Natural Health Care

This guide takes the project from a ZIP file to a live production website with:

- Supabase PostgreSQL + Auth + Storage
- Backend API on Render
- Public website on Vercel
- Admin panel on Vercel
- All source code in one GitHub repository

You will need free accounts on **GitHub**, **Supabase**, **Render** and **Vercel**. Keep the backend's service-role key private — it goes only into Render.

---

## Step 0 — What you need before starting

- The extracted `CompleteClinicWebsite` folder.
- Node.js 20 or newer (only for local checks; cloud hosts install dependencies themselves).
- Git installed on your computer.
- A GitHub account, Supabase account, Render account and Vercel account.
- The clinic's admin email address (for example `clinic@example.com`) and a strong password (12+ characters).

Choose names now; replace the examples throughout this guide:

| Thing | Example name you can use |
| --- | --- |
| GitHub repository | `vivek-clinic-website` |
| Supabase project | `vivek-clinic` |
| Render backend service | `vivek-clinic-api` → `https://vivek-clinic-api.onrender.com` |
| Vercel public project | `vivek-clinic` → `https://vivek-clinic.vercel.app` |
| Vercel admin project | `vivek-clinic-admin` → `https://vivek-clinic-admin.vercel.app` |

Your real URLs will be shown by Render and Vercel. Write them down as you go.

---

## Step 1 — Create the Supabase project and database

1. Sign in at <https://supabase.com> and create a new project. Choose a strong database password and save it safely.
2. Wait until the project finishes provisioning.
3. Open **SQL Editor → New query** and run these four files **in order** from `04-DATABASE/supabase/migrations/`:
   1. `202612160001_initial_schema.sql` — all 13 tables, checks, indexes, triggers.
   2. `202612160002_rls.sql` — Row Level Security and the `is_admin()` helper.
   3. `202612160003_storage.sql` — the `clinic-media` public bucket and storage policies.
   4. `202612160004_seed_content.sql` — initial clinic content (specialists, clinics, timings, medicines, focus areas, contact details, footer).
4. Check **Storage** in the sidebar: the `clinic-media` bucket must exist and be marked **Public**.
5. Open **Project Settings → API** and copy these three values:
   - **Project URL** → `SUPABASE_URL`
   - **anon public key** → `SUPABASE_ANON_KEY`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY` (secret — backend only)

### What the seed does and does not include

- Included: clinic details, two specialists, two branches and timings, two medicines, focus-area chips, contact numbers, footer and site settings — all taken from the clinic's supplied homepage reference.
- Not included: **no patient testimonials and no notifications**. The site shows empty states until the clinic adds real, consented content in the Admin Panel. Never invent medical claims or testimonials.
- Review the seeded medicine text in the Admin Panel before announcing the site.

### Important notes

- Do not edit `auth.users` by hand.
- The seed migration inserts content only if those rows do not already exist; re-running it later will not overwrite your edited content.
- If you prefer the Supabase CLI, link the project and run `supabase db push` for the migrations, then run the seed SQL in the SQL Editor. All migrations are safe to run again, except policy blocks that drop and recreate themselves.

---

## Step 2 — Create the first administrator

The Admin Panel signs in through **Supabase Auth**, and the API allows access only to users who also have an active row in `admin_profiles`.

1. In Supabase, open **Authentication → Users → Add user → Create new user**.
2. Enter the clinic admin email and a strong password. Keep **Auto Confirm User** enabled. Create the user.
3. Copy the new user's **UID** (UUID).
4. Open `04-DATABASE/create_first_admin.sql`, replace:
   - `PASTE-AUTH-USER-UUID-HERE` with the copied UUID
   - `admin@example.com` with the same email
   - optionally change `Clinic Administrator` to the real name
5. Run that SQL in the SQL Editor. The verification query at the bottom should show your profile with `is_active = true` and `email_confirmed = true`.

Security notes:

- Do not share the admin password over chat or email. Send it through a password manager or let the administrator set it after first sign-in (**Account Settings → Change password**).
- To add a second trusted administrator later, create another Auth user and insert its UUID into `admin_profiles` using the example at the bottom of `create_first_admin.sql`.
- To revoke access, set `is_active = false` or delete the `admin_profiles` row, then delete the Auth user.

---

## Step 3 — Put the source code on one GitHub repository

Open a terminal in the `CompleteClinicWebsite` folder.

```bash
git init
git add .
git status
```

Check that `git status` does **not** list `node_modules`, `dist`, `.env`, `.demo-data` or `uploads`. The included `.gitignore` excludes them. Only `.env.example` files should be committed.

```bash
git commit -m "Initial clinic website: public frontend, admin panel, backend, database"
git branch -M main
```

Create an empty repository on GitHub (no README, no .gitignore, no license), for example `vivek-clinic-website`. Then connect and push:

```bash
git remote add origin https://github.com/YOUR-USERNAME/vivek-clinic-website.git
git push -u origin main
```

> If you use SSH, use `git@github.com:YOUR-USERNAME/vivek-clinic-website.git` instead.

From now on, every deployment host connects to this one repository and uses a different **root directory**.

---

## Step 4 — Deploy the backend to Render

1. Sign in at <https://render.com> → **New + → Web Service**.
2. Connect GitHub and select `vivek-clinic-website`.
3. Fill the form:
   - **Name:** `vivek-clinic-api`
   - **Root Directory:** `03-BACKEND`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Instance type:** the plan you want (Starter or higher is recommended for production; free instances sleep when idle, so the first request after a pause is slower).
4. Add these **Environment Variables** (use **Add Environment Variable** for each):

| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `PUBLIC_BASE_URL` | `https://vivek-clinic-api.onrender.com` (your actual Render URL after creation; you can update it once Render shows the final URL) |
| `CORS_ORIGINS` | `https://vivek-clinic.vercel.app,https://vivek-clinic-admin.vercel.app` (use your real Vercel URLs from Step 5; you can save now and correct later) |
| `DATA_MODE` | `supabase` |
| `SUPABASE_URL` | your Project URL |
| `SUPABASE_ANON_KEY` | your anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | your service_role secret key |
| `SUPABASE_STORAGE_BUCKET` | `clinic-media` |
| `MAX_IMAGE_MB` | `10` |
| `MAX_VIDEO_MB` | `50` |

Do **not** set `DEMO_ADMIN_*` or `DEMO_AUTH_SECRET` in production. Do not set `DATA_MODE=demo`.

About `PORT`: Render provides `PORT` automatically and the backend uses it. Locally it defaults to `5000`. Do not override `PORT` unless Render support asks you to.

If your repository root on GitHub contains an extra top-level folder, prefix the Root Directory accordingly (for example `CompleteClinicWebsite/03-BACKEND`). The rule is the same everywhere: root directory points to the folder that contains that app's `package.json`.

5. Click **Create Web Service**. Wait for the deploy log to show the service is live.
6. Open `https://YOUR-RENDER-URL/api/health`. Expected:

```json
{"status":"ok","mode":"supabase","storage":"supabase","time":"..."}
```

If this fails, open the Render **Logs** tab. The most common cause is a missing Supabase environment variable; the backend refuses to start and names the missing variable.

---

## Step 5 — Deploy both frontends to Vercel

Create **two separate Vercel projects** from the same GitHub repository. Set environment variables **before** the first production deployment because Vite bakes them into the build.

### 5A — Public website

1. Sign in at <https://vercel.com> → **Add New → Project** → import `vivek-clinic-website`.
2. Set:
   - **Project Name:** `vivek-clinic` (this becomes `https://vivek-clinic.vercel.app`)
   - **Root Directory:** `01-FRONTEND`
   - **Framework Preset:** Vite (should be detected automatically)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variables (for **Production**, and Preview if you want previews to work):

| Key | Value |
| --- | --- |
| `VITE_API_URL` | `https://vivek-clinic-api.onrender.com/api` (your Render URL + `/api`) |
| `VITE_ADMIN_URL` | `https://vivek-clinic-admin.vercel.app` (your admin Vercel URL; optional) |

4. Click **Deploy**. Wait for the build to finish, then open the public URL.

### 5B — Admin panel

1. Return to the Vercel dashboard → **Add New → Project** → import the same `vivek-clinic-website` repository again.
2. Set:
   - **Project Name:** `vivek-clinic-admin`
   - **Root Directory:** `02-ADMIN-PANEL`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variables:

| Key | Value |
| --- | --- |
| `VITE_API_URL` | `https://vivek-clinic-api.onrender.com/api` |
| `VITE_PUBLIC_SITE_URL` | `https://vivek-clinic.vercel.app` |

4. Click **Deploy**. Open the admin URL. You should see the sign-in page, not the public website.

> **Important:** Vercel environment variables are read at build time. If you change a `VITE_*` variable later, go to **Deployments → Redeploy** (or push a new commit). Changing Supabase keys on Render only requires a Render restart/redeploy, not a Vercel rebuild.

Both Vercel projects include a `vercel.json` with SPA rewrites so routes such as `/specialists`, `/happy-patients`, `/login` and `/specialists` work on page refresh, plus cache/security headers.

---

## Step 6 — Connect the URLs and run the go-live checklist

1. Confirm the exact Vercel URLs (public and admin). If either differs from what you entered earlier, update these values:
   - **Render → Environment → `CORS_ORIGINS`** = `https://your-public.vercel.app,https://your-admin.vercel.app` (comma separated, exact `https://` origins, **no trailing slash**). Save; Render redeploys automatically.
   - **Render → Environment → `PUBLIC_BASE_URL`** = your Render service URL, no trailing slash.
   - **Vercel admin → `VITE_PUBLIC_SITE_URL`** = your exact public URL, then redeploy the admin project.
   - **Vercel public → `VITE_ADMIN_URL`** = your admin URL (optional), then redeploy the public project if you change it.
2. Open the public website and check:
   - [ ] Home page loads with clinic name, hero, specialists, About, clinic tabs, weekly timings, contact cards, chips and footer.
   - [ ] Clicking a mobile number opens the phone dialer (`tel:` link).
   - [ ] Switching clinic tabs shows Salempur and Bhatpar Rani details; Salempur shows closed on Thursday.
   - [ ] Google Maps buttons open the correct locations.
   - [ ] Pages load directly and on refresh: `/specialists`, `/about`, `/clinics`, `/medicines`, `/happy-patients`, `/notifications`, `/contact`.
3. Open the Admin Panel in a new browser tab:
   - [ ] Sign in with the first administrator email and password created in Step 2.
   - [ ] Wrong password shows an error; protected URLs redirect to `/login` when signed out.
   - [ ] Overview counts load (specialists, clinics, medicines, media).
   - [ ] Edit a website setting or home headline and save it. Refresh the public website and confirm the change appears.
   - [ ] Upload a small image (JPG/PNG, under 10 MB) in the Media Library and confirm it appears; open its URL in a new tab.
   - [ ] Upload a short MP4 (under 50 MB) as a Happy Patient review with consent confirmed, publish it, then open `/happy-patients` on the public site and play the video in the popup.
   - [ ] Add a notification with a start time in the past and an end time an hour in the future. It appears in the banner and on `/notifications`. Set the end time to the past and confirm it disappears after refresh.
   - [ ] Create a test review or notification, then delete it, so no test data stays on the live site.
4. Change the administrator password from **Account Settings** if someone else created the account.
5. Open the public site on a real phone and check the layout, navigation, call buttons and clinic tabs.

When every box is checked, the site is live.

---

## Custom domain (optional)

- **Public website:** Vercel project → Settings → Domains → add your domain (for example `vivekacupressure.com`) and follow the DNS instructions. Add `https://vivekacupressure.com` to Render `CORS_ORIGINS` if the public site will call the API from that domain. Keep the Vercel URL in `CORS_ORIGINS` too if visitors may still use it.
- **Admin panel:** use a separate subdomain such as `admin.vivekacupressure.com` and add its exact origin to `CORS_ORIGINS`.
- **Backend:** optional custom API subdomain such as `api.vivekacupressure.com`; if you use it, update `PUBLIC_BASE_URL` on Render and `VITE_API_URL` on both Vercel projects, then redeploy all three.

Every URL change means restarting/redeploying the affected service. CORS errors after adding a domain almost always mean `CORS_ORIGINS` is missing the new exact origin.

---

## Day-to-day updates

### Content updates
Use the Admin Panel. No deployment is needed. Uploaded files go to the `clinic-media` Supabase Storage bucket; content goes to Supabase PostgreSQL.

### Code updates
Commit and push to `main` on GitHub. Render and both Vercel projects rebuild automatically from the same repository (each using its own root directory). Database changes are manual: add a new SQL file under `04-DATABASE/supabase/migrations/` and run it in the Supabase SQL Editor (or use the Supabase CLI).

### Media cleanup
Deleting a file in **Media Library** removes it from Supabase Storage and the `media_library` table. Any page that still uses that file URL will show a missing image until you replace it. Deleting a Happy Patients review does not delete its video file from the Media Library; remove unused files separately.

---

## Backups and recovery

- Supabase **Database → Backups** for database backups (availability depends on your plan), or `pg_dump` using the database connection string.
- Keep a copy of the `clinic-media` Storage bucket. The Media Library also lists every file URL.
- Keep the GitHub repository private or protected; it contains source code, not secrets. Never commit `.env` files or the service-role key.
- If a key is ever exposed (for example, pasted into a chat), rotate it immediately in Supabase and update Render.

---

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| `This website origin is not allowed to call the API.` (403) | The browser origin is not in `CORS_ORIGINS`. Add the exact frontend URL (`https://...`, no trailing slash, no path), save, and wait for Render to redeploy. Check for `http` vs `https` and `www` vs non-`www`. |
| Frontend shows “Could not load content” or network errors | `VITE_API_URL` is wrong or the backend is asleep/unreachable. Open `YOUR-RENDER-URL/api/health`. Correct `VITE_API_URL` in Vercel (must end with `/api`), then **redeploy** the Vercel project. On Render's free plan the first request after idle can take up to a minute. |
| Admin login returns “Invalid email or password” | Use the Supabase Auth user's email and password, not the demo credentials. Reset the password in Supabase Auth if needed. |
| Admin login succeeds in Supabase but the API returns 403 | The user exists in Auth but has no active `admin_profiles` row. Run `create_first_admin.sql` with that user's UUID. |
| Backend crashes on start with “missing required settings” | One of `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` is missing on Render, or `DATA_MODE=demo` is set without demo variables. Set `DATA_MODE=supabase` and add the missing keys. |
| Upload fails with “Bucket not found” | Migration 003 was not run or `SUPABASE_STORAGE_BUCKET` does not match `clinic-media`. Run migration 003 and check the bucket name. |
| Upload fails with a 50 MB or video error | The bucket/free-plan limit is 50 MB and the backend default is 50 MB for videos, 10 MB for images. Compress the video (720p or 1080p MP4, short clips). To change limits, update `MAX_IMAGE_MB`/`MAX_VIDEO_MB` on Render **and** `file_size_limit` in the bucket settings/SQL. |
| Refreshing `/happy-patients` on Vercel gives 404 | `vercel.json` is missing from the Vercel project root or the Root Directory is wrong. Deploy from `01-FRONTEND` or `02-ADMIN-PANEL` so that folder's `vercel.json` is used. |
| Happy Patients review will not publish | Open the review in **Edit**, confirm the patient consent checkbox, and save. Publishing without consent is blocked by design. |
| An expired notification still shows | It may be cached by an old backend version. Confirm `DATA_MODE=supabase` and that the latest backend is deployed. The API sends `Cache-Control: no-store` and filters notices by `start_date`/`end_date` on every request. |
| Page looks unstyled or shows old content after deploy | Hard refresh the browser (Ctrl/Cmd + Shift + R). If you changed a `VITE_*` variable, redeploy the Vercel project — env changes do not apply to an existing build. |
| Render service sleeps and loads slowly | Free instances spin down after inactivity. Upgrade to a paid instance for an always-on clinic website. |

To view backend logs in real time, open the Render service → **Logs**. For frontend build and runtime issues, open the Vercel project → **Deployments → (latest) → Build Logs** and the browser Developer Tools Console.

---

## Manual steps that cannot be automated

You must do these yourself because they need your private accounts and secrets:

1. Creating the Supabase project, running the SQL, and creating the Auth administrator.
2. Creating the GitHub repository and pushing the code.
3. Creating the Render web service with Supabase environment variables.
4. Creating both Vercel projects and setting their environment variables.
5. Updating the final URLs in `CORS_ORIGINS`, `PUBLIC_BASE_URL`, `VITE_PUBLIC_SITE_URL` and optionally `VITE_ADMIN_URL` after the hosts assign your URLs.
6. Reviewing seeded clinic/medicine content, uploading real clinic photos/videos, and adding real patient testimonials only with consent.

For the verification that was already completed on this codebase and what remains for you to verify with live accounts, see `DEPLOYMENT-GUIDE/TESTING-REPORT.md`.
