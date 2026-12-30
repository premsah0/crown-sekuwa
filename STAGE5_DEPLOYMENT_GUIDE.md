# Stage 5 — Production Deployment Guide (Crown Sekuwa)

Architecture:
- **Frontend**: Cloudflare Pages (`https://crownsekuwa.com` & `https://www.crownsekuwa.com`)
- **Backend API**: Linux VPS with Gunicorn + Nginx + PostgreSQL + Certbot SSL (`https://api.crownsekuwa.com`)

---

## 1. Files Added & Updated for Production

### Backend (`backend/`)
- `backend/requirements.txt` — Kept all 9 existing pinned packages intact and added `gunicorn` and `psycopg[binary]`.
- `backend/config/settings.py` — Environment-driven switching between local dev and production:
  - `DJANGO_ENV`, `SECRET_KEY` (also honors `DJANGO_SECRET_KEY`), `DEBUG` (also honors `DJANGO_DEBUG`; defaults to `False` when `DJANGO_ENV=production`), `ALLOWED_HOSTS` (also honors `DJANGO_ALLOWED_HOSTS`).
  - Database auto-switch: parses `DATABASE_URL` (`postgres://`/`postgresql://`) via stdlib `urllib.parse`, or uses `DB_ENGINE`/`DB_NAME`/`DB_USER`/`DB_PASSWORD`/`DB_HOST`/`DB_PORT`, falling back to SQLite for local dev.
  - `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` read from env.
  - `STATIC_URL = '/static/'` and `STATIC_ROOT = BASE_DIR / 'staticfiles'`.
  - When `DEBUG` is `False`, enables `SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')`, `SESSION_COOKIE_SECURE = True`, `CSRF_COOKIE_SECURE = True`, `SECURE_CONTENT_TYPE_NOSNIFF = True`, and `X_FRAME_OPTIONS = 'DENY'`.
- `backend/.env.production.example` — Complete production env template.
- `backend/deploy/gunicorn.service` — Systemd unit running `config.wsgi:application` over Unix socket `/run/gunicorn-crown-sekuwa/crown_sekuwa.sock`.
- `backend/deploy/nginx-api.crownsekuwa.com.conf` — Nginx reverse proxy for `api.crownsekuwa.com` with `/static/` and `/media/` aliases and `client_max_body_size 100M;` for hero and testimonial videos.

### Frontend (`frontend/`)
- `frontend/public/_redirects` — `/* /index.html 200` so Cloudflare Pages serves the SPA shell for `/loyalty` and `/admin` on direct refresh.
- `frontend/.env.production.example` — `VITE_API_URL=https://api.crownsekuwa.com/api`.
- `frontend/src/lib/api.ts` & `frontend/src/lib/adminApi.ts` — Exported and shared `API_BASE_URL` read from `import.meta.env.VITE_API_URL` (falls back to `http://127.0.0.1:8000/api` only when unset in local dev).

---

## 2. Backend Deployment on Linux VPS (Ubuntu / Debian)

### A. Install System Dependencies
```bash
sudo apt update
sudo apt install -y python3-venv python3-pip postgresql postgresql-contrib nginx certbot python3-certbot-nginx
```

### B. Create PostgreSQL Database & User
```bash
sudo -u postgres psql
```
Inside `psql`:
```sql
CREATE DATABASE crownsekuwa;
CREATE USER crownsekuwa_user WITH PASSWORD 'STRONG_DB_PASSWORD';
ALTER ROLE crownsekuwa_user SET client_encoding TO 'utf8';
ALTER ROLE crownsekuwa_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE crownsekuwa_user SET timezone TO 'UTC';
GRANT ALL PRIVILEGES ON DATABASE crownsekuwa TO crownsekuwa_user;
\q
```

### C. Deploy Code & Create Virtual Environment
Upload or clone the repository to `/var/www/crown_sekuwa`, then:
```bash
cd /var/www/crown_sekuwa/backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

### D. Configure Production Environment
```bash
cp .env.production.example .env
nano .env
```
Generate a strong secret key:
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(50))"
```
Fill in `SECRET_KEY`, `DB_PASSWORD`, and optional `GOOGLE_PLACES_API_KEY`.

### E. Migrate, Collect Static Files, Seed & Create Admin User
```bash
mkdir -p media staticfiles
python manage.py check --deploy
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py seed_crown_sekuwa
python manage.py createsuperuser
```

Ensure `www-data` owns `media/` (so Gunicorn can save uploads and Nginx can serve them):
```bash
sudo chown -R www-data:www-data /var/www/crown_sekuwa/backend/media /var/www/crown_sekuwa/backend/staticfiles
```

### F. Start Gunicorn Systemd Service
```bash
sudo cp /var/www/crown_sekuwa/backend/deploy/gunicorn.service /etc/systemd/system/gunicorn-crown-sekuwa.service
sudo systemctl daemon-reload
sudo systemctl enable --now gunicorn-crown-sekuwa
sudo systemctl status gunicorn-crown-sekuwa
```

### G. Configure Nginx & Enable HTTPS (Certbot)
```bash
sudo cp /var/www/crown_sekuwa/backend/deploy/nginx-api.crownsekuwa.com.conf /etc/nginx/sites-available/api.crownsekuwa.com
sudo ln -s /etc/nginx/sites-available/api.crownsekuwa.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```
After DNS propagates (Section 4), issue the TLS certificate:
```bash
sudo certbot --nginx -d api.crownsekuwa.com
sudo systemctl reload nginx
```

Verify the live API:
```bash
curl https://api.crownsekuwa.com/api/settings/
```

---

## 3. Frontend Deployment on Cloudflare Pages

### Option A: Git-Connected Build (Recommended)
1. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select the `CROWN_SEKUWA` repository.
2. Configure build settings:
   - **Root directory**: `frontend`
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
3. Add **Environment variable** (Production & Preview):
   - `VITE_API_URL` = `https://api.crownsekuwa.com/api`
4. Deploy. Cloudflare Pages will automatically honor `dist/_redirects` (`/* /index.html 200`) so `/loyalty` and `/admin` work on direct load and browser refresh.
5. Under **Custom Domains**, attach `crownsekuwa.com` and `www.crownsekuwa.com`.

### Option B: Direct CLI Upload (`wrangler`)
```bash
cd /Users/premsah/Desktop/CROWN_SEKUWA/frontend
VITE_API_URL=https://api.crownsekuwa.com/api npm run build
npx wrangler pages deploy dist --project-name=crown-sekuwa
```

---

## 4. Cloudflare DNS Record Setup

In **Cloudflare Dashboard → `crownsekuwa.com` → DNS → Records**:

| Type | Name | Target / Content | Proxy Status | Notes |
| --- | --- | --- | --- | --- |
| `A` | `api` | `<YOUR_VPS_IPV4>` | DNS only (grey) during Certbot, then Proxied (orange) optional | Points `api.crownsekuwa.com` to the Django VPS. Use **Full (strict)** SSL/TLS mode in Cloudflare if proxied. |
| `AAAA` | `api` | `<YOUR_VPS_IPV6>` *(optional)* | Match `A` record | Include only if your VPS has IPv6 configured in Nginx. |
| `CNAME` | `@` | `<project>.pages.dev` | Proxied (orange) | Automatically created when attaching `crownsekuwa.com` in Cloudflare Pages. |
| `CNAME` | `www` | `<project>.pages.dev` | Proxied (orange) | Automatically created when attaching `www.crownsekuwa.com` in Cloudflare Pages. |

> **Tip**: If using Cloudflare proxy (orange cloud) in front of `api.crownsekuwa.com`, set Cloudflare **SSL/TLS → Overview** to **Full (strict)** after Certbot installs the Let's Encrypt cert on the VPS. Note that Cloudflare's free tier caps single HTTP upload bodies at **100 MB**, matching `client_max_body_size 100M;` in Nginx — keep hero/testimonial videos under ~50 MB (or host on R2/Stream).

---

## 5. Pre-Deployment Verification Results

Run locally after Stage 5 updates:

- **Backend check**: `./.venv/bin/python manage.py check`
  - Result: **`System check identified no issues (0 silenced).`**
- **Backend tests**: `./.venv/bin/python manage.py test api`
  - Result: **`Ran 11 tests in 4.821s — OK`**
- **Frontend build**: `npm run build` (`tsc -b && vite build`)
  - Result: **`✓ built in 351ms`** (`exit code 0`)
  - `dist/index.html` — `0.94 kB` (`gzip: 0.50 kB`)
  - `dist/assets/index-HmUquYyR.css` — `51.43 kB` (`gzip: 9.12 kB`)
  - `dist/assets/AdminDashboardPage-C5wZWvR4.js` — `60.48 kB` (`gzip: 12.69 kB`, lazy chunk)
  - `dist/assets/index-rKLz3l1u.js` — `539.33 kB` (`gzip: 174.59 kB`)
- **SPA Redirects check**: `dist/_redirects` verified present (`19 bytes`, contents: `/* /index.html 200`).

### Post-Launch Checklist
1. Visit `https://crownsekuwa.com/admin`, sign in with your superuser credentials, and update:
   - Real `whatsapp_number`, `phone_display`, `address`, `opening_hours`
   - `google_maps_url`, `google_review_url`, `google_place_id` (then run **Sync from Google**)
   - Looping `hero_video` (or external URL) and final dish photos
2. Test a sample WhatsApp order, table booking, `/loyalty` lookup, and direct page refresh on `/loyalty` and `/admin`.
