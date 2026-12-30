# Stage 4 Admin Dashboard Audit Report — Crown Sekuwa

Generated after replacing `AdminPlaceholderPage.tsx` with the complete mobile-friendly Black & Gold Admin Portal at `/admin`.

## 1. Admin Components & API Helpers Created

### Types & API Layer
- `frontend/src/types/index.ts` — Added `LoyaltyMemberAdmin`, `LoyaltyStampResponse`, `LoyaltyRedeemResponse`, `GoogleSyncResponse`, `CategoryInput`, and `ReviewInput`.
- `frontend/src/lib/adminApi.ts` — Full JWT-authenticated API helper module:
  - Auth: `loginAdmin`, `logoutAdmin`, `hasStoredToken`, `setAuthExpiredHandler`, `extractApiError`.
  - Settings: `getAdminSettings`, `updateSettings(formData, onUploadProgress?)`.
  - Categories: `getAdminCategories`, `createCategory`, `updateCategory`, `deleteCategory`.
  - Menu Items: `getAdminMenuItems`, `createMenuItem`, `updateMenuItem`, `deleteMenuItem`.
  - Testimonials: `getAdminTestimonials`, `createTestimonial`, `updateTestimonial`, `deleteTestimonial`.
  - Reviews: `getAdminReviews`, `createReview`, `updateReview`, `deleteReview`, `syncGoogleReviews`.
  - Loyalty: `getLoyaltyMembers(search?)`, `stampLoyalty(phone, name?)`, `redeemLoyalty(id)`.

### Components & Page
- `frontend/src/components/admin/AdminLogin.tsx` — Obsidian & Gold sign-in screen with `BrandLogo`, Username, Password (visibility toggle), error banner, and link back to live site.
- `frontend/src/components/admin/AdminToast.tsx` — Accessible toast notification banner (`role="status"`, success/error styling).
- `frontend/src/components/admin/SettingsTab.tsx` — Edits all `SiteSetting` fields, uploads `logo` and looping `hero_video` (`multipart/form-data`) with progress bar, external `hero_video_url`, contact/Google Places fields, story, socials, and footer tagline.
- `frontend/src/components/admin/MenuTab.tsx` — Category CRUD (add, rename, reorder, active/hidden toggle, delete) plus Menu Item add/edit modal with image upload & preview, NPR price, description, `is_veg`, instant `is_available` & `is_featured` toggles, and delete.
- `frontend/src/components/admin/TestimonialsTab.tsx` — Video testimonial CRUD modal with `video_file` upload or external `video_url`, `thumbnail` upload, customer details, caption, featured toggle, and sort order.
- `frontend/src/components/admin/ReviewsTab.tsx` — Reviews list with instant `is_visible` toggle, add/edit/delete manual review modal, and **`Sync from Google`** button displaying API status/response feedback.
- `frontend/src/components/admin/LoyaltyTab.tsx` — Quick **`+1 Visit Stamp`** card (auto-creates new guests, highlights newly unlocked `CROWN-XXXX` code), searchable members table (`visits / 7` progress bar, lifetime visits, reward code badge), **`Quick Select`**, and **`Redeem Reward`** action.
- `frontend/src/pages/AdminDashboardPage.tsx` — Responsive layout (desktop sticky sidebar + mobile scrollable tab bar), header actions (**`View Live Site`** and **`Logout`**), auth gate, toast host, and live propagation of saved `SiteSetting` changes back to `App.tsx`.
- `frontend/src/App.tsx` — Lazy-loads `AdminDashboardPage` via `React.lazy()` + `<Suspense>` at `/admin` and removed `AdminPlaceholderPage.tsx`.

## 2. JWT Auth & Protected Endpoints Wired

- Login calls `POST /api/auth/token/`, storing `access_token` and `refresh_token` in `localStorage`.
- Existing request interceptor in `frontend/src/lib/api.ts` attaches `Authorization: Bearer <access>`.
- Response interceptor in `frontend/src/lib/adminApi.ts` intercepts `401` responses (excluding `/auth/token/` and `/auth/token/refresh/`), runs a single-flight `POST /api/auth/token/refresh/` call to rotate tokens, retries the failed request once, and triggers clean logout (`AdminLogin` + session-expired toast) if refresh fails.
- All protected endpoints wired:
  - `GET / PATCH /api/admin/settings/` (`multipart/form-data`)
  - `/api/admin/categories/` (GET, POST, PATCH, DELETE)
  - `/api/admin/menu-items/` (GET, POST, PATCH, DELETE — `multipart/form-data`)
  - `/api/admin/testimonials/` (GET, POST, PATCH, DELETE — `multipart/form-data`)
  - `/api/admin/reviews/` (GET, POST, PATCH, DELETE)
  - `POST /api/admin/reviews/sync-google/`
  - `GET /api/admin/loyalty/?q=`
  - `POST /api/admin/loyalty/stamp/`
  - `POST /api/admin/loyalty/<id>/redeem/`

## 3. Build & Lint Verification

Command: `rm -f src/pages/AdminPlaceholderPage.tsx && npm run build && npm run lint`

- **`tsc -b && vite build`**: **PASSED** (`exit code 0`, `built in 327ms`).
  - `dist/index.html` — `0.94 kB` (`gzip: 0.50 kB`)
  - `dist/assets/index-HmUquYyR.css` — `51.43 kB` (`gzip: 9.12 kB`)
  - `dist/assets/AdminDashboardPage-DKaiASIY.js` — `60.51 kB` (`gzip: 12.75 kB`, lazy chunk)
  - `dist/assets/index-BPmU4pVO.js` — `539.32 kB` (`gzip: 174.59 kB`)
  - Non-blocking Vite warning: main chunk is `539 kB` (can optionally split `framer-motion` / `lucide-react` vendor chunks in Stage 5).
- **`oxlint`**: **PASSED** (`0 errors`, `8 warnings` — non-blocking React Compiler / Fast Refresh advisories across 28 files).

## 4. Stage 5 Deployment Checklist (Cloudflare Pages + Django VPS)

### Frontend (Cloudflare Pages)
- Set build command: `npm run build`, output directory: `dist`, root directory: `frontend`.
- Set env var: `VITE_API_URL=https://api.<yourdomain>/api`.
- Add `frontend/public/_redirects` containing `/* /index.html 200` so direct visits to `/loyalty` and `/admin` return the SPA shell instead of a 404.
- Confirm production `whatsapp_number`, `google_maps_url`, `google_review_url`, and `hero_video` are updated via `/admin`.

### Backend (Django VPS)
- Configure `backend/.env` with strong `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=False`, `DJANGO_ALLOWED_HOSTS=api.<yourdomain>`, `CORS_ALLOWED_ORIGINS=https://<yourdomain>,https://www.<yourdomain>`, and optional `GOOGLE_PLACES_API_KEY`.
- Switch database from SQLite to PostgreSQL (recommended for production) or configure automated SQLite backups.
- Install and run Gunicorn behind Nginx/Caddy with TLS (Let's Encrypt), setting `client_max_body_size 100M;` for hero/testimonial video uploads.
- Serve `/static/` (`collectstatic`) and `/media/` via Nginx/Caddy (or move media to Cloudflare R2 / S3).
- Run `python manage.py migrate`, `python manage.py createsuperuser`, and optionally `python manage.py seed_crown_sekuwa`.
- Verify live CORS, JWT login/refresh, file uploads, and `/api/loyalty/check/`.
