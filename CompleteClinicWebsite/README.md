# Vivek Acupressure & Natural Health Care — Complete Clinic Website

A full, working clinic website with three separate parts:

1. **Public website** (`01-FRONTEND`) — React + Vite, open to everyone, no login.
2. **Admin panel** (`02-ADMIN-PANEL`) — React + Vite, separate app protected by administrator login.
3. **Backend API** (`03-BACKEND`) — Node.js + Express, Supabase PostgreSQL/Auth/Storage in production.

Everything the visitor sees on the public website can be changed from the Admin Panel — no source code edit and no redeploy.

---

## What is included

| Folder | What it is |
| --- | --- |
| `01-FRONTEND/` | Public website: Home, Specialists, About, Clinics & Timings, Special Medicine, Happy Patients, Notifications, Contact, 404 |
| `02-ADMIN-PANEL/` | Secure admin app with 13 sections: Overview, Website Settings, Home Page, Specialists, About Clinic, Clinics and Timings, Special Medicine, Happy Patients, Notifications, Contact Details, Footer, Media Library, Account Settings |
| `03-BACKEND/` | Express API: public content, admin authentication, CRUD, reorder, publish/hide, image and video uploads, media deletion |
| `04-DATABASE/` | Complete Supabase SQL: 13 tables, relationships, indexes, Row Level Security, storage bucket + policies, seed content, first-admin script |
| `DEPLOYMENT-GUIDE/` | Step-by-step production deployment guide and the testing report |

### Public website sections

- **Home** — clinic name/logo, hero banner, headline, introduction, statistics, specialists preview, clinic introduction, clinic tabs with weekly timings and live open/closed status, contact cards, focus-area chips, Happy Patients preview, latest notifications, footer.
- **Specialists** — photo, name, qualification, specialization, experience, description, call button.
- **About** — clinic introduction, therapy information, images and clinic details.
- **Clinics & Timings** — multiple branches, address, phone numbers, Google Maps link, weekly opening hours, closed days, temporary closure notices, call to book.
- **Special Medicine** — name, image, description, intended use, patient information, how and when to take, precautions.
- **Happy Patients** — video review cards with thumbnail, patient name or anonymous label, review title/description, optional date. Tapping a card opens a popup video player.
- **Notifications** — title, description, image, start/end date, published status. Expired or not-yet-started notices are hidden automatically on every public request.
- **Contact** — multiple phone numbers with `tel:` call buttons, clinic address, Google Maps link.
- **Footer** — editable clinic name, description, navigation links, contact information and copyright.

### Design

The public homepage follows the supplied reference design: light mint glass cards, deep green and gold accents, gradient lighting, pill navigation, clinic tabs with a sliding lens, and Hindi content. Dark mode is supported through the system preference (`prefers-color-scheme`). The admin panel uses the dark green glass theme. The layout is mobile-first and tested at 390 px width.

---

## Architecture

```text
Visitor ──► Public website (Vercel) ──┐
                                      ├──► Express API (Render) ──► Supabase PostgreSQL
Administrator ──► Admin panel (Vercel)┘         │                 └► Supabase Storage (images/videos)
                                                └──► Supabase Auth (administrator login)
```

- The **service-role key exists only on the backend** (Render environment variables). It is never sent to either frontend.
- The public frontend only knows `VITE_API_URL` (and an optional `VITE_ADMIN_URL`).
- The admin frontend only knows `VITE_API_URL` and `VITE_PUBLIC_SITE_URL`.
- Admin API routes require a valid bearer token from Supabase Auth and an active row in `admin_profiles`.
- All content responses use `Cache-Control: no-store`, so saving in the Admin Panel appears on the next public page load or refresh — no frontend rebuild is needed.

---

## Quick start (local computer, no Supabase needed)

For local testing you can run the whole stack in **demo mode**. Demo mode keeps data in `03-BACKEND/.demo-data/store.json` and uploaded files in `03-BACKEND/uploads/`. It is for local testing only — **never use demo mode in production**.

Open three terminals in the project folder.

### 1. Backend (port 5000)

```bash
cd 03-BACKEND
cp .env.example .env
```

Edit `.env`:

```env
NODE_ENV=development
PORT=5000
PUBLIC_BASE_URL=http://localhost:5000
CORS_ORIGINS=http://localhost:5173,http://localhost:5174
DATA_MODE=demo
DEMO_ADMIN_EMAIL=admin@vivekclinic.local
DEMO_ADMIN_PASSWORD=ChangeThisDemoPassword123!
DEMO_AUTH_SECRET=replace-with-a-long-random-secret-at-least-24-characters
```

Then run:

```bash
npm install
npm run dev
```

Health check: <http://localhost:5000/api/health> → `{"status":"ok","mode":"demo",...}`.

### 2. Public website (port 5173)

```bash
cd 01-FRONTEND
cp .env.example .env
npm install
npm run dev
```

Open <http://localhost:5173>.

### 3. Admin panel (port 5174)

```bash
cd 02-ADMIN-PANEL
cp .env.example .env
npm install
npm run dev
```

Open <http://localhost:5174> and sign in with the `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` from the backend `.env`.

> The demo password above is an example. Change it before testing with real data. Demo mode is not connected to Supabase.

### Demo mode test script

```bash
cd 03-BACKEND
npm test
```

This runs the API test suite in demo mode. See `DEPLOYMENT-GUIDE/TESTING-REPORT.md` for what is covered.

---

## Running with Supabase (production stack)

Follow `DEPLOYMENT-GUIDE/README.md`. In short:

1. Create a Supabase project and run the four SQL migrations in order (`04-DATABASE/supabase/migrations/`).
2. Create the first administrator in Supabase Auth and link it with `04-DATABASE/create_first_admin.sql`.
3. Push this project to one GitHub repository.
4. Deploy `03-BACKEND` to Render with `DATA_MODE=supabase` and the Supabase keys.
5. Deploy `01-FRONTEND` and `02-ADMIN-PANEL` as two Vercel projects.
6. Set the exact Vercel URLs in the backend `CORS_ORIGINS` variable and redeploy if needed.

---

## Environment variables

### Backend (`03-BACKEND/.env`)

| Variable | Example | Notes |
| --- | --- | --- |
| `NODE_ENV` | `production` | Use `production` on Render |
| `PORT` | `5000` | Locally 5000; Render provides its own `PORT` automatically |
| `PUBLIC_BASE_URL` | `https://vivek-clinic-api.onrender.com` | Public base URL used to build uploaded file URLs |
| `CORS_ORIGINS` | `https://vivek-clinic.vercel.app,https://vivek-clinic-admin.vercel.app` | Exact allowed origins, comma separated, no trailing slash |
| `DATA_MODE` | `supabase` | `supabase` for production; `demo` for local testing only |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | Project Settings → API |
| `SUPABASE_ANON_KEY` | `eyJ...` | Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | `eyJ...` | **Backend only. Never put this in Vercel or frontend code.** |
| `SUPABASE_STORAGE_BUCKET` | `clinic-media` | Must match the bucket created by migration 003 |
| `MAX_IMAGE_MB` | `10` | Image upload limit |
| `MAX_VIDEO_MB` | `50` | Video upload limit (Supabase free plan bucket limit is 50 MB) |
| `DEMO_ADMIN_EMAIL` | `admin@vivekclinic.local` | Demo mode only |
| `DEMO_ADMIN_PASSWORD` | strong password | Demo mode only |
| `DEMO_AUTH_SECRET` | long random string (24+ chars) | Demo mode only |
| `DEMO_DATA_FILE` | `./.demo-data/store.json` | Optional demo data path |
| `UPLOAD_DIR` | `./uploads` | Optional demo upload path |

### Public frontend (`01-FRONTEND/.env`)

| Variable | Example |
| --- | --- |
| `VITE_API_URL` | `https://vivek-clinic-api.onrender.com/api` |
| `VITE_ADMIN_URL` | `https://vivek-clinic-admin.vercel.app` (optional; leave empty to hide the admin link) |

### Admin panel (`02-ADMIN-PANEL/.env`)

| Variable | Example |
| --- | --- |
| `VITE_API_URL` | `https://vivek-clinic-api.onrender.com/api` |
| `VITE_PUBLIC_SITE_URL` | `https://vivek-clinic.vercel.app` |

Variables starting with `VITE_` are baked into the frontend build and are visible to visitors. Only put public URLs there.

---

## How the admin panel works

1. Sign in at the Admin Panel URL.
2. Choose a section from the left sidebar.
3. Add or edit content. Upload images and videos directly, or pick them from the Media Library.
4. Click **Save**. Public pages show the change on the next load or refresh.
5. Use **Published / Hidden** switches to control what appears publicly.

### Rules built into the system

- **Patient consent:** a Happy Patients entry cannot be saved as published unless consent is confirmed. This is enforced in the admin form, in API validation, in the database check constraint, and on the public read policy. Publish only real patient reviews with the patient's permission.
- **Notifications:** public requests return only published notices where the current time is between `start_date` and `end_date`. Expired notices hide automatically.
- **Medicine information:** only enter instructions approved by the clinic. The seeded medicine text comes from the homepage reference content supplied by the clinic; review it in the Admin Panel before going live.
- **No fake testimonials:** the seed data contains **no** Happy Patients or Notifications entries. Empty states are shown until the clinic adds real ones.
- **Clinic timings:** the seed shows Salempur 10:00 AM–5:00 PM, closed Thursday; Bhatpar Rani timings are left blank with “Call to confirm timing”, matching the supplied reference. Edit them in **Clinics and Timings**.

### API overview

| Area | Routes |
| --- | --- |
| Health | `GET /api/health` |
| Public content | `GET /api/public/content`, `/specialists`, `/branches`, `/medicines`, `/happy-patients`, `/notifications`, `/site-settings` |
| Admin auth | `POST /api/admin/auth/login`, `/refresh`, `/logout`; `GET /api/admin/auth/me`; `PUT /api/admin/auth/profile`; `POST /api/admin/auth/change-password` |
| Admin content | `/api/admin/specialists`, `/branches`, `/branches/:id/timings`, `/branches/:id/closures`, `/medicines`, `/happy-patients`, `/notifications`, `/hero-content`, `/about`, `/contact`, `/footer`, `/site-settings` |
| Admin media | `GET /api/admin/media`, `POST /api/admin/media/upload`, `DELETE /api/admin/media/:id` |

Every admin content resource supports `GET` list, `POST` create, `PUT /:id` update, `PATCH /:id/status` publish/hide, `DELETE /:id`, and `POST /reorder` where ordering applies.

### Security features

- Helmet security headers, strict CORS allowlist, JSON size limit and rate limiting (general + stricter login limiter).
- Zod validation for all inputs, upload MIME + size checks, safe file names.
- Public API serves only published content and strips private columns.
- Supabase RLS enabled on all 13 tables; public reads limited to published/active rows; writes only for active admins.
- Admin frontend sends `X-Robots-Tag: noindex, nofollow`, `X-Frame-Options: DENY`.
- No secrets in either frontend build.

---

## Project commands

| Folder | Command | Purpose |
| --- | --- | --- |
| `01-FRONTEND` | `npm run dev` | Local public site |
| | `npm run build` | Production build to `dist/` |
| `02-ADMIN-PANEL` | `npm run dev` | Local admin panel |
| | `npm run build` | Production build to `dist/` |
| `03-BACKEND` | `npm run dev` | Local API with auto-restart |
| | `npm start` | Production API start |
| | `npm test` | API test suite (demo mode) |

Node.js 20 or newer is required.

---

## Documentation

- `DEPLOYMENT-GUIDE/README.md` — complete deployment steps for Supabase, GitHub, Render and Vercel, first administrator setup, go-live checklist and troubleshooting.
- `DEPLOYMENT-GUIDE/TESTING-REPORT.md` — what was actually tested, commands and results, and what still needs manual verification with real accounts.
- `04-DATABASE/README.md` — database tables, migrations, RLS and administrator setup.

---

© 2026 Vivek Acupressure & Natural Health Care, Salempur. All rights reserved.
