# Testing Report — Vivek Acupressure & Natural Health Care

**Date:** 16 December 2026
**Environment:** Local Linux workspace, Node.js 24.x, Chromium browser through Playwright; backend and storage tested in **local demo mode** (`DATA_MODE=demo`).
**Not available during testing:** live Supabase project/credentials, GitHub, Render and Vercel accounts.

This report lists only what was actually run and seen. It separates verified behaviour from items that still need live verification.

---

## 1. Automated API tests — PASSED (13 / 13)

Command:

```bash
cd 03-BACKEND
npm test
```

The suite (`03-BACKEND/tests/api.test.mjs`) boots the real Express app against the demo repository and temporary local upload storage. It passed **13 of 13** tests on the final code.

Covered:

| # | Test area | What it verified |
| --- | --- | --- |
| 1 | Health and CORS | `GET /api/health` returns OK; disallowed origins are rejected with 403 |
| 2 | Public content | Seeded site content loads; private fields are not exposed; empty Happy Patients/Notifications initially |
| 3 | Auth | Valid demo login returns a token; bad password fails; `/me` works; admin routes reject missing/invalid tokens; logout invalidates token |
| 4 | Specialists CRUD | Create, read, update, publish/hide, reorder, delete and public visibility rules |
| 5 | Clinics and timings | Branch create/update; per-day timings; temporary closure; Thursday closure handling |
| 6 | Special medicine | Create, update, hide, delete and public visibility |
| 7 | Happy Patients consent guard | Creating/updating a published review without consent is rejected; publishing without consent is rejected |
| 8 | Notification scheduling | Active notice appears publicly; hidden, future and expired notices do not; updating dates changes visibility |
| 9 | Singleton content | Website settings, home hero, About, Contact and Footer updates save and return on public API |
| 10 | Uploads | Image upload accepted; wrong file type and oversized files rejected; video upload accepted; URL returned |
| 11 | Media deletion | Uploaded file is deleted from storage and library; missing media returns 404 |
| 12 | Account settings | Profile name update; wrong current password rejected; password change works and new password logs in |
| 13 | Unknown route | API 404 returns the standard error shape |

Notes:

- Tests in demo mode use an in-memory data store and temporary files; they do not touch any real database.
- **Supabase mode is not exercised by the automated tests.** The Supabase repository, Auth calls and Storage calls were written and build against the Supabase client, but could not be run without a Supabase project.

---

## 2. Production builds — PASSED

| App | Command | Result |
| --- | --- | --- |
| Public frontend | `cd 01-FRONTEND && npm run build` | Vite 5.4.21 build succeeded; `dist/index.html`, CSS and JS bundles generated |
| Admin panel | `cd 02-ADMIN-PANEL && npm run build` | Vite 5.4.21 build succeeded; `dist/index.html`, CSS and JS bundles generated |

Dependencies were installed from the included `package-lock.json` files. Build warnings such as bundle-size notes are informational; there were no build errors.

---

## 3. Browser checks — Public website (Chromium, 1440×1000 and 390×844)

The built public frontend was served with `/api` and `/uploads` proxied to the local backend, matching the production architecture.

### Routes and content

- `/` (Home), `/specialists`, `/about`, `/clinics`, `/medicines`, `/happy-patients`, `/notifications`, `/contact` and an unknown URL (404 page) all loaded with the expected titles and content.
- No JavaScript console errors or page errors were recorded while visiting these routes.
- Large desktop screenshot of the homepage and medicine page, plus a full-page 390 px mobile screenshot, were visually reviewed.
- Mobile (390 px): layout is single-column, no horizontal page overflow (`document.scrollWidth` 375 px inside a 390 px viewport with scrollbar), nav is horizontally scrollable, all cards stack, the footer stacks. All sections remained readable.

### Interactions checked

- **Clinic tabs:** clicking **Bhatpar Rani** switched the panel to “Bhatpar Rani Clinic”, showed “Call to confirm timing” for all seven days, and kept Salempur as “closed Thursday” — matching the seeded data.
- **Phone links:** `tel:` links were present with the expected numbers (`tel:+916386491513`, `tel:+917379855344`).
- **Hero and footer logo:** after fixing an invalid `&` in the logo SVG's `aria-label`, the logo loaded correctly in the top bar, hero placeholder and footer (`naturalWidth` 150, not a broken image).
- **Notifications:** a temporary published notice with start time one hour in the past and end time 24 hours ahead showed in the home banner and on `/notifications` with formatted dates. After deletion it disappeared.
- **Happy Patients + popup video player:** a temporary test review was added through the API with a real 5-second MP4 (1.1 MB, 960×540 sample video) and a published status. On `/happy-patients` and the home preview, the video card appeared. Clicking the card opened the `role="dialog"` popup, the video loaded from the server and **played** (`currentTime` advanced past 1.3 s, `readyState` 4, `videoWidth` 960), and `Escape` closed the dialog. Screenshots of the popup were reviewed.
- All temporary test content (test review, test notice, test video, test hero image) was deleted after verification. The preview data store is not part of the deliverable.

### Not seeded on purpose

- Happy Patients and Notifications are empty in the seed. The supplied homepage reference contained an example patient story, but it was not published because it is not a confirmed real, consented testimonial. The clinic must add real ones.

---

## 4. Browser checks — Admin Panel (Chromium, 1440×1000)

The admin production build was served through the same proxy/backend on the preview hostname.

- **Login and protection:** unauthenticated visit redirected to `/login`. Wrong-origin requests were rejected by CORS until the preview hostname was added to `CORS_ORIGINS`, after which login with the demo administrator succeeded. After login the app redirected to the Overview; protected navigation worked; no password field remained.
- **All 13 sections loaded** via the sidebar with the correct page heading and no error banners: Overview, Website Settings, Home Page, Specialists, About Clinic, Clinics and Timings, Special Medicine, Happy Patients, Notifications, Contact Details, Footer, Media Library, Account Settings.
- **Real end-to-end edit + upload:** on **Home Page**, an 800×1000 PNG was uploaded through the hero image field. The admin preview loaded it, the toast read “Image uploaded…”, **Save home page** succeeded, and the preview URL was the public hostname `/uploads/hero/...png`. On the public homepage the hero image then displayed as the `800×1000` image. This confirms admin upload → save → public page without redeploying.
- **Happy Patients edit modal:** opened **Edit** on the test review; title, patient label, publish status and consent checkbox were present and correctly filled. Screenshot reviewed.
- **Media Library:** the uploaded media appeared with previews and actions; deleting test files removed them from the library (API and UI verification).
- **Visual review:** screenshots of Overview, Happy Patients, Home Page editor and the patient edit modal were reviewed; the layout matches the dark green glass admin theme.
- **Console note:** during the first admin check, a failed request was logged for a preview-only test video URL that had been stored with `localhost:5000`; it was caused by test data created before the preview hostname was configured, not by application code. The test record and file were deleted afterwards. Admin pages did not log any application exceptions.

---

## 5. Not tested — requires real accounts or live services

These items are implemented in the source but were **not** verified against live services because the required credentials/accounts were not available:

| Item | Status | What you need to do |
| --- | --- | --- |
| Supabase PostgreSQL queries, migrations and RLS in production | Not tested live | Create a Supabase project, run migrations 001–004, deploy backend and repeat the checklist in `DEPLOYMENT-GUIDE/README.md` Step 6 |
| Supabase Auth sign-in, token refresh, logout, password change | Not tested live | Create the first admin and sign in through the deployed Admin Panel |
| Supabase Storage image/video uploads and deletions | Not tested live | Upload an image and a short video from the deployed Admin Panel and confirm both public URLs load |
| Render backend deployment | Not tested live | Follow Step 4 and check `/api/health` |
| Vercel public and admin deployments, SPA rewrites, headers | Not tested live | Follow Step 5 and refresh deep links such as `/happy-patients` and `/login` |
| GitHub push and automatic redeploys | Not tested live | Follow Step 3 |
| Real mobile devices, Safari, Firefox | Not tested | Check on a real phone and at least one additional browser after deployment |
| Very large videos (near 50 MB) and slow mobile uploads | Not tested | Test with the kind of video the clinic will actually publish; compress to 720p/1080p MP4 |
| Real clinic photos and real patient videos | Not available | Upload through the Admin Panel |
| Accessibility audit with screen readers | Not run | Basic labels, dialog roles, focus styles and keyboard Escape handling were checked in code/browser only |

---

## 6. Summary

| Area | Result |
| --- | --- |
| Backend API (demo mode) | **13 / 13 tests passed** |
| Frontend production build | **Passed** |
| Admin production build | **Passed** |
| Public routes, interactions, video modal, notifications, responsive layout | **Passed in Chromium desktop + 390 px mobile** |
| Admin login, all 13 sections, image upload/save propagation, patient edit modal | **Passed in Chromium desktop (demo backend)** |
| Supabase / Render / Vercel / GitHub live deployment | **Not tested — manual account setup required** |

No claim is made that the site has been tested against a live Supabase project or on Vercel/Render. Use the go-live checklist in `DEPLOYMENT-GUIDE/README.md` after completing those steps.
