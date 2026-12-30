# Stage 2 Backend Audit Report — Crown Sekuwa

Generated after completing models, DRF endpoints, Django Admin registration, seed command, migrations, and automated tests.

## 1. Models & Migrations Created

Migration: `backend/api/migrations/0001_initial.py` (applied cleanly to SQLite alongside Django core migrations).

| Model | Purpose | Key Notes |
| --- | --- | --- |
| `SiteSetting` | Singleton restaurant & hero configuration | Enforces `pk=1` via `save()` and `get_solo()`; supports `hero_video`, `hero_video_url`, `logo`, WhatsApp/contact info, Google Places fields, hours, story, socials, and footer text. |
| `Category` | Menu categories | Unique `slug`, ordered by `order`, `name`; `is_active` toggle. |
| `MenuItem` | Menu items | `ForeignKey(Category, related_name='items', on_delete=CASCADE)`, NPR `price` (`PositiveIntegerField`), optional `image`, `is_veg`, `is_available`, `is_featured`, `order`. |
| `VideoTestimonial` | Customer video reels | Optional `video_file` (`upload_to='testimonials/'`), `video_url`, optional `thumbnail`, `is_featured`, `order`. |
| `GoogleReview` | Google & manual reviews | `rating` validated `1–5`, `source` (`google` / `manual`), `is_visible`. |
| `LoyaltyMember` | 7-visit loyalty card | Unique normalized digit-only `phone`, `visits` (`0–7`), `total_lifetime_visits`, `reward_code` (`CROWN-XXXX`), `reward_claimed`, `last_visit_at`. |

All 6 models are registered in `backend/api/admin.py` (with add/delete guards on `SiteSettingAdmin` to preserve singleton behavior and slug prepopulation on `CategoryAdmin`).

## 2. API Endpoints

### Public Read Endpoints (`AllowAny`)
- `GET /api/settings/` — Singleton `SiteSetting`.
- `GET /api/menu/` — Active categories with nested available `MenuItem`s. Supports `?category=<slug>` and `?featured=true`.
- `GET /api/testimonials/` — Featured `VideoTestimonial`s ordered by `order`.
- `GET /api/reviews/` — Visible `GoogleReview`s plus `google_rating` and `google_review_url` from `SiteSetting`.
- `GET /api/loyalty/check/?phone=<phone>` — Privacy-safe lookup returning `found`, `name`, `visits`, `target_visits`, `visits_remaining`, `reward_unlocked`, and `reward_code` (only when unlocked and unclaimed). Never exposes `phone` or other guests' data.

### Auth Endpoints (`rest_framework_simplejwt`)
- `POST /api/auth/token/` — Obtain JWT access + refresh pair.
- `POST /api/auth/token/refresh/` — Refresh access token (rotation enabled).

### Protected Admin Endpoints (`IsAuthenticated` via JWT Bearer token)
- `GET / PUT / PATCH /api/admin/settings/` — View/update singleton settings (`multipart/form-data`, form, and JSON parsers enabled for `logo` and `hero_video` uploads).
- `/api/admin/categories/` — Full CRUD `ModelViewSet`.
- `/api/admin/menu-items/` — Full CRUD `ModelViewSet` (`multipart/form-data` supported for `image`).
- `/api/admin/testimonials/` — Full CRUD `ModelViewSet` (`multipart/form-data` supported for `video_file` and `thumbnail`).
- `/api/admin/reviews/` — Full CRUD `ModelViewSet`.
- `POST /api/admin/reviews/sync-google/` — Fetches `rating`, `googleMapsUri`, and `reviews` from Google Places API (New) using `GOOGLE_PLACES_API_KEY` env var + `SiteSetting.google_place_id`, deduplicating on `(source='google', author_name, text)`. Returns HTTP `400` with a descriptive JSON message when either config value is missing, and HTTP `502` on upstream failures.
- `GET /api/admin/loyalty/` — List/search loyalty members via `?q=` or `?search=` (name or phone).
- `POST /api/admin/loyalty/stamp/` — Creates member if missing, increments `visits` and `total_lifetime_visits`, sets `last_visit_at`, and generates a unique `CROWN-XXXX` code when `visits` reaches `7` (atomic `select_for_update()`). Blocks extra stamps while an unlocked reward is unclaimed.
- `POST /api/admin/loyalty/<id>/redeem/` — Marks unlocked reward claimed and resets `visits` to `0` while keeping `total_lifetime_visits` intact. Rejects double redeems or members without an active reward.

## 3. Verification Results

- `python manage.py makemigrations` & `migrate`: **OK** (`api/migrations/0001_initial.py` applied cleanly).
- `python manage.py seed_crown_sekuwa`: **OK** — seeded:
  - 1 `SiteSetting` (`Crown Sekuwa`, `Lalitpur, Nepal`)
  - 5 `Category` rows (`Sekuwa & Grill`, `Momo & Starters`, `Mains & Thali`, `Combos & Platters`, `Drinks`)
  - 10 `MenuItem` rows with realistic NPR pricing and no broken image paths
  - 3 visible `GoogleReview` rows
  - 1 `LoyaltyMember` (`9841000001`, `Aarav Shrestha`, `5/7` visits)
- `python manage.py check`: **`System check identified no issues (0 silenced).`**
- `python manage.py test api -v 2`: **`Ran 11 tests in 4.870s — OK`**
  - Covered: public read endpoints, `?category=` / `?featured=true` filtering, privacy & validation on `/api/loyalty/check/`, JWT `401` enforcement across all 11 admin endpoints, authenticated CRUD & settings PATCH, Google sync graceful unconfigured failure & mocked deduplicated sync, full 7-visit loyalty stamp → `CROWN-XXXX` unlock → public check → extra-stamp guard → redeem reset → double-redeem guard → cycle 2 continuity, and `seed_crown_sekuwa` idempotency.

## 4. Warnings, Edge Cases & Ready Items for Stage 3 (Frontend UI)

- **Admin login setup**: No superuser was created in `db.sqlite3`. Create one before testing JWT login from the Stage 3 admin UI:
  `cd backend && ./.venv/bin/python manage.py createsuperuser`
- **Google Reviews sync env var**: `GOOGLE_PLACES_API_KEY` is blank in `backend/.env.example`, and `google_place_id` is empty on the seeded `SiteSetting`. Set both in `backend/.env` / Admin Settings to enable live Google sync.
- **Phone normalization edge case**: `normalize_phone()` strips non-digits without guessing country codes (`+977 984-123-4567` → `9779841234567`, `984-123-4567` → `9841234567`). Consistent client-side formatting or country-code convention in Stage 3 will prevent duplicate member records for the same guest.
- **Media files in production**: `MEDIA_URL` is served by Django only when `DEBUG = True`. In production, serve `/media/` via Nginx, Caddy, S3, or Cloudinary.
- **Default `SECRET_KEY`**: Set `DJANGO_SECRET_KEY` and `DJANGO_DEBUG=False` in `backend/.env` before deploying.
- **Dark-theme logo asset**: The existing `frontend/public/logo.png` uses gold and black artwork (designed for a light background). Stage 3 should either pair it with a subtle light medallion/pill on the `#0A0A0A` obsidian UI or supply a gold-and-ivory dark-mode variant.
