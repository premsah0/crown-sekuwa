# Stage 3 Frontend Audit Report — Crown Sekuwa

Generated after building the complete Black & Gold public frontend, routing, WhatsApp ordering/booking/inquiry workflows, cursor ember trail, and 7-Crown Loyalty page.

## 1. Components, Pages & Utilities Created

### Types, API & Context
- `frontend/src/types/index.ts` — TypeScript interfaces matching all Django serializers (`SiteSetting`, `MenuItem`, `Category`, `VideoTestimonial`, `GoogleReview`, `ReviewsResponse`, `LoyaltyCheckResponse`, `CartItem`).
- `frontend/src/lib/api.ts` — Axios instance (`VITE_API_URL`, default `http://127.0.0.1:8000/api`), Bearer JWT interceptor, `resolveMediaUrl()` helper, `DEFAULT_SITE_SETTINGS` fallback, and typed helpers (`getSettings`, `getMenu`, `getTestimonials`, `getReviews`, `checkLoyalty`).
- `frontend/src/lib/whatsapp.ts` — `formatNPR()` and WhatsApp deep-link builders (`buildCartOrderWhatsAppUrl`, `buildTableBookingWhatsAppUrl`, `buildInquiryWhatsAppUrl`, `buildLoyaltyClaimWhatsAppUrl`).
- `frontend/src/context/CartContext.tsx` — LocalStorage-backed cart state (`crown_sekuwa_cart_v1`) exposing `items`, `isOpen`, `openCart`, `closeCart`, `addItem`, `removeItem`, `updateQty`, `clearCart`, `getItemQuantity`, `totalItems`, and `subtotal`.

### Components
- `frontend/src/components/BrandLogo.tsx` — Renders `/logo.png` (or `settings.logo` when uploaded) inside a warm ivory medallion badge (`bg-ivory ring-1 ring-gold/40`) so the gold-and-black mark stays razor-sharp on `#0A0A0A`.
- `frontend/src/components/CursorEmberTrail.tsx` — Desktop-only (`(pointer: fine)`), `prefers-reduced-motion` aware `<canvas>` overlay (`pointer-events-none fixed inset-0 z-50`), capped at 18 active GPU-friendly particles (ember sparks, flame flecks, and subtle herb/spice accents) that drift upward and fade at 60fps while pausing `requestAnimationFrame` when idle.
- `frontend/src/components/Navbar.tsx` — Sticky glass-dark navbar with `BrandLogo`, smooth-scroll links (*Menu, Testimonials, Reviews, Reserve, Loyalty*), Cart button with gold item-count badge, and animated mobile hamburger drawer.
- `frontend/src/components/HeroSection.tsx` — Full-viewport (`min-h-dvh`) autoPlay/loop/muted/playsInline video banner (`settings.hero_video || settings.hero_video_url`) with obsidian-and-gold radial fallback gradient, `hero_headline`, `hero_subtext`, and CTAs (**Order on WhatsApp** → `#menu`, **Book a Table** → `#reserve`).
- `frontend/src/components/MenuSection.tsx` — Category filter pills (`All` + active categories from Django), loading skeletons, retry error state, responsive card grid with black-and-gold flame placeholder when `image` is null, Veg/Non-Veg indicator dot, Featured pill, NPR pricing, and `+ Add` / inline `- qty +` stepper.
- `frontend/src/components/CartDrawer.tsx` — Slide-out drawer with Escape-key dismissal, body scroll lock, quantity controls, item removal, subtotal, Delivery/Pickup toggle, conditional address field, kitchen note, form validation, WhatsApp checkout, and confirmation view.
- `frontend/src/components/TestimonialsSection.tsx` — Vertical `9:16` dark-and-gold reel carousel (horizontal snap scroll on mobile, responsive grid on tablet/desktop), modal video playback with sound, Escape/backdrop close, and clean empty state when no reels exist yet.
- `frontend/src/components/ReviewsSection.tsx` — Rating badge (`google_rating ★ on Google`), optional `Leave a Review` CTA linking to `google_review_url`, and visible `GoogleReview` card grid.
- `frontend/src/components/ReserveSection.tsx` — Two-tab form (**Book a Table** & **General Inquiry** with purpose dropdown: *Catering / Private Party, Corporate Event, Feedback, Collaboration, Other*) submitting straight to WhatsApp.
- `frontend/src/components/Footer.tsx` — Editable `about_story`, `address`, `google_maps_url`, `opening_hours`, `phone_display`, social links, quick links (including `/loyalty`), and `footer_text`.

### Pages & Routing (`frontend/src/App.tsx`)
- `/` → `HomePage` (`frontend/src/pages/HomePage.tsx`)
- `/loyalty` → `LoyaltyPage` (`frontend/src/pages/LoyaltyPage.tsx`) with phone lookup, 7-Crown Stamp Card UI, unlocked `CROWN-XXXX` code highlight + **Claim on WhatsApp** button, and friendly unregistered state.
- `/admin` → `AdminPlaceholderPage` (`frontend/src/pages/AdminPlaceholderPage.tsx`) — clean Stage 4 placeholder route.
- Wrapped in `<MotionConfig reducedMotion="user">`, `<CartProvider>`, and `<BrowserRouter>` with fallback wildcard redirect to `/`.

## 2. API Endpoints Wired Up

| Frontend Call | Backend Endpoint | Purpose |
| --- | --- | --- |
| `getSettings()` | `GET /api/settings/` | Populates navbar, hero, WhatsApp number, footer, and defaults. |
| `getMenu(category?, featured?)` | `GET /api/menu/` | Loads active categories with nested available menu items. |
| `getTestimonials()` | `GET /api/testimonials/` | Loads featured `9:16` video testimonials. |
| `getReviews()` | `GET /api/reviews/` | Loads visible Google reviews, `google_rating`, and `google_review_url`. |
| `checkLoyalty(phone)` | `GET /api/loyalty/check/?phone=` | Looks up guest's 7-Crown stamp progress and unlocked reward code. |

## 3. Build & Lint Verification

Command: `cd frontend && npm run build && npm run lint`

- **`tsc -b && vite build`**: **PASSED** (`exit code 0`, `built in 334ms`).
  - `dist/index.html` — `0.94 kB` (`gzip: 0.50 kB`)
  - `dist/assets/index-B6EI3JYV.css` — `44.47 kB` (`gzip: 8.05 kB`)
  - `dist/assets/index-B83xODF0.js` — `538.53 kB` (`gzip: 173.88 kB`)
  - Non-blocking Vite notice: JS bundle exceeds 500 kB (good candidate for route-level `React.lazy()` code-splitting in Stage 4).
- **`oxlint`**: **PASSED** (`0 errors`, `4 warnings` in `Footer.tsx`, `HomePage.tsx`, `CartContext.tsx`, and `Navbar.tsx` — minor React Compiler / Fast Refresh advisories).

## 4. Edge Cases & Readiness Notes for Stage 4 (`/admin` Dashboard)

- **Logo dark-mode asset**: `/logo.png` uses gold & black artwork, so `BrandLogo` frames it inside a crisp ivory pill (`bg-ivory`). If you later replace `frontend/public/logo.png` with a gold-and-ivory transparent version, remove the ivory pill background in `BrandLogo.tsx`.
- **Route-level code splitting**: Once Stage 4 adds the `/admin` dashboard, wrap `/admin` (and optionally `/loyalty`) with `React.lazy()` + `<Suspense>` to keep the initial public bundle well below 500 kB.
- **JWT auth flow**: `frontend/src/lib/api.ts` already attaches `Authorization: Bearer <access_token>` from `localStorage.getItem('access_token')`. Stage 4 should add refresh-token handling on `401` responses via `POST /api/auth/token/refresh/` and a protected route guard around `/admin`.
- **WhatsApp phone defaults**: Seeded `whatsapp_number` is placeholder `9779800000000`; update it in Stage 4 Admin Settings before going live.
- **Testing without live Chrome/dev server**: Per instructions, no browser, Chrome instance, or dev server was started during Stage 3.
