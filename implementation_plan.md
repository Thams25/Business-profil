# Build Plan: Kerala Local Business Mini-Website & Lead Engine

Based on [PRD Kerala Local Business Mini-Website & Lead Engine.md](file:///c:/Users/Thams/programs/Business%20profil/PRD%20Kerala%20Local%20Business%20Mini-Website%20%26%20Lead%20Engine.md).

## 1. PRD Review & Key Implementation Insights

The PRD is well-scoped for a 12-week pilot in Thrissur with a ₹15k–₹25k cash budget and founder-led manual onboarding for the first 10–25 businesses.

> **Scope update requested:** Expanding beyond the PRD's original single-vertical non-goal to support **3 composable templates** from day one, powered by a single shared profile engine so switching templates never loses business data.
>
> - **Template 1 — Clinics & Healthcare (`clinic`):** Dental, skin, Ayurveda, diagnostics. Emphasizes consultation timings, doctor/specialist info, appointment request, Google review & UPI QR.
> - **Template 2 — Local Service & Trade MSMEs (`service_msme`):** Interior designers, AC/appliance repair, event planners, photographers. Emphasizes **Photo Portfolio + Instant WhatsApp Quote + UPI QR**.
> - **Template 3 — Retail, Cafes & Salons (`retail_cafe_salon`):** Shops, cafes, bakeries, salons. Emphasizes **1-Tap Google Review Booster + Instagram/Catalog Link + Festival Offer Banner**.

### Important gaps / realities to design around now
1. **SMS OTP & Indian DLT registration:** Real SMS OTP in India requires TRAI DLT approval and templates, which can take days/weeks. Build an **auth provider abstraction** so founder-assisted onboarding works immediately (email magic link / phone + dev/pilot code) and SMS/WhatsApp OTP (e.g., MSG91 / Supabase Phone Auth) plugs in without refactoring.
2. **Bilingual *content* vs bilingual *UI*:** Translation files cover buttons/labels (`en` / `ml`), but owner-entered data (business name, about, services, timings note) also needs optional Malayalam + English fields with graceful fallback when only one language is filled.
3. **Permanent dynamic QR codes:** Never encode `/:slug` directly inside the QR. Encode `/q/:shortCode` (an immutable 6–8 char code). The owner can rename their business or slug later and every printed standee continues to work.
4. **Founder "Concierge" mode:** Since you will manually build the first 10–20 clinic profiles in person, include a lightweight creator/admin flow (or fast draft-and-claim link) so you can create a profile in under 5 minutes and hand ownership to the doctor's phone later.
5. **Healthcare privacy (DPDP Act readiness):** Clinics are sensitive. Add a clear privacy link, minimal fields on enquiries (no diagnoses/medical records/file uploads), and a small notice on the enquiry form advising patients not to submit sensitive medical details or emergencies.
6. **Low-end Android & slow 4G (<3s load):**
   - Server-render public pages (`/[slug]`) with ISR/caching.
   - Compress uploaded photos client-side to WebP (max ~800px wide, <150 KB) before upload.
   - Load `Noto Sans Malayalam` with `display: swap` and avoid heavy JS bundles on public pages.
7. **Brand neutrality:** Brand name/domain are still open—store brand name, base URL, and support WhatsApp in a single config file (`src/config/site.ts`) + env vars so renaming is a one-line change.

---

## 2. Recommended Architecture & Tech Stack

Designed to stay within the PRD's free/starter hosting tier (₹2,500–₹4,000 for domain + hosting).

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | **Next.js (App Router, TypeScript)** | Fast SSR/ISR public pages for SEO & speed, API routes/Server Actions, built-in `next/font` & metadata |
| Styling | **Tailwind CSS** | Mobile-first responsive layouts, tiny CSS bundle, fast iteration |
| Database & Storage | **Supabase (Postgres + Auth + Storage)** | Matches PRD budget, built-in RLS, file buckets for logos/photos/UPI QR, easy backups |
| Validation | **Zod** | Shared schemas between mobile builder forms and server actions |
| QR Codes | **`qrcode` (server-side SVG & PNG)** | Fast, zero external API cost, supports print-ready SVG export & UPI QR generation |
| i18n | **Typed dictionaries (`en.ts` / `ml.ts`)** | Zero runtime bloat, easy for native Malayalam speakers to review/edit |
| Notifications | **WhatsApp click-to-chat (`wa.me`) + optional Resend email** | Zero WhatsApp API cost during pilot; email acts as reliable secondary alert |
| Hosting | **Vercel (free/hobby) + `.in` domain** | Zero-ops deploys, automatic HTTPS, global CDN |
| PWA | **Web App Manifest + lightweight service worker** | Installable "Add to Home Screen" experience for clinic owners on Android |

> **Local dev strategy:** If Supabase credentials aren't configured yet, we can either start directly with Supabase free tier or include a clean repository layer so you can preview the entire UI/builder immediately with local JSON/SQLite seed data before connecting production Postgres.

---

## 3. Application Routes & Responsive UX

Mobile-first (360–430px primary viewport), gracefully scaling to desktop/tablet for the builder (split **form on left + live mobile preview frame on right** on ≥1024px; sticky **Edit / Preview** tab switcher on mobile).

### Public Customer Experience (ultra-lightweight, template-driven)
- `/[slug]` — Server-rendered mini-website rendered by a single composable `ProfileRenderer` driven by `template_id`:
  - Shared foundation: Language toggle (`മലയാളം` / `EN`), hero (logo, name, tagline, open/closed badge, cover photo), sticky action bar (**Call**, **WhatsApp**, **Directions**, primary template CTA), opening hours, services/catalog, enquiry DB-first form, UPI QR section.
  - **Template 1 (`clinic`):** Consultation hero & doctor/specialty badge → Appointment Request widget (preferred date/slot, service — no medical records) → Treatments & fees → Timings & location → Google Review link → UPI QR.
  - **Template 2 (`service_msme`):** Bold cover + **Instant WhatsApp Quote** CTA (prefills service, area & budget/message) → **Photo Portfolio masonry/grid gallery** with lightbox & project captions → Services ("Ask for quote" default) → **UPI QR** advance/payment card → Enquiry form.
  - **Template 3 (`retail_cafe_salon`):** Dismissible/scheduled **Festival Offer Banner** (e.g., Onam/Vishu/Christmas offer text + expiry + WhatsApp claim CTA) → Prominent **1-Tap Google Review Booster** card → **Instagram & Full Catalog** quick-link pills → Featured items/menu → Hours & directions → UPI QR.
- `/q/[shortCode]` — Immutable dynamic QR redirector: logs `qr_scan` event and 302-redirects to `/[slug]?src=qr`.
- `/privacy`, `/terms` — Minimal DPDP-compliant privacy policy and terms.

### Business Owner Experience (Dashboard & Builder)
- `/login` — Phone OTP login (pluggable provider) + email/magic-link fallback for early pilot onboarding.
- `/onboarding` — Fast 3-step mobile setup wizard (<10 min target):
  1. **Choose Template** (visual cards for Clinics, Service & Trade MSMEs, Retail/Cafes/Salons) + language preference, business name, WhatsApp/phone, slug
  2. Location, hours & template quick-field (e.g., clinic timings, portfolio upload, or festival offer + Instagram link)
  3. Add 1–3 services/items + UPI & publish → immediate QR code & WhatsApp share link
- `/dashboard` — Clean owner home:
  - Share card (copy link, share on WhatsApp, view/download QR PNG/SVG, standee preview)
  - Summary counters (enquiries, views, QR scans — P1 ready)
  - Quick links to Edit Profile, Services, Leads, Reviews, Settings
- `/dashboard/builder` — Mobile-responsive tabbed profile builder with live preview:
  - **Template & Identity** (switch between the 3 templates safely without losing data; bilingual name/tagline/about, logo, cover, accent color preset)
  - **Contact & Hours** (phone, WhatsApp, Google Maps link, Instagram URL, external catalog link, address, daily open/close times)
  - **Template Extras** (context-aware panel: Clinic doctor/slots note *or* MSME Instant Quote prompt & service areas *or* Retail Festival Offer Banner with title/badge/validity/CTA + Review Booster toggle)
  - **Services & Portfolio** (add/edit/reorder/delete items with photo, price or "Ask for quote", bilingual title; portfolio gallery with captions for MSMEs & Retail)
  - **Payments & Reviews** (upload UPI QR image *or* enter UPI ID to generate QR; Google Review link)
  - **Publish & URL** (slug editor with validation & reserved-word check; live QR remains unchanged)
- `/dashboard/qr` — Dynamic QR studio: download PNG (screen), SVG (print shop), and a print-ready **reception desk standee sheet** (logo, clinic name, Malayalam/English CTA, QR code).
- `/dashboard/leads` — Enquiry inbox (P0: list + call/WhatsApp reply; P1: status `new/contacted/won/lost`, notes, prefilled WhatsApp quote templates).
- `/dashboard/settings` — UI language, notification email/WhatsApp, **Export my data (JSON/CSV)**, **Delete profile & data**.

---

## 4. Database Schema (Postgres / Supabase)

```mermaid
erDiagram
  users ||--o{ businesses : owns
  businesses ||--o{ services : offers
  businesses ||--o{ gallery_photos : displays
  businesses ||--o{ enquiries : receives
  businesses ||--o{ qr_codes : resolves
  businesses ||--o{ analytics_events : tracks

  businesses {
    uuid id PK
    uuid owner_id FK
    text slug UK
    text template_id
    text default_lang
    text name_en
    text name_ml
    text tagline_en
    text tagline_ml
    text about_en
    text about_ml
    text category
    text phone
    text whatsapp
    text email
    text instagram_url
    text catalog_url
    text address_en
    text address_ml
    text maps_url
    text google_review_url
    text logo_url
    text cover_url
    text upi_id
    text upi_qr_url
    jsonb hours
    jsonb template_config
    text theme_color
    boolean is_published
    timestamptz created_at
    timestamptz updated_at
  }

  qr_codes {
    text short_code PK
    uuid business_id FK
    text target_type
    boolean is_active
    timestamptz created_at
  }

  services {
    uuid id PK
    uuid business_id FK
    text name_en
    text name_ml
    text description_en
    text description_ml
    integer price_inr
    boolean ask_for_quote
    text image_url
    integer sort_order
    boolean is_active
  }

  gallery_photos {
    uuid id PK
    uuid business_id FK
    text image_url
    text caption
    integer sort_order
  }

  enquiries {
    uuid id PK
    uuid business_id FK
    text customer_name
    text customer_phone
    text service_id
    text preferred_slot
    text message
    text status
    text notes
    text source
    timestamptz created_at
  }

  analytics_events {
    uuid id PK
    uuid business_id FK
    text event_type
    text source
    timestamptz created_at
  }
```

### Template Registry & `template_config` Shape
Instead of hardcoding conditional chaos across components, keep a single config registry (`src/config/templates.ts`) defining section order, default accent, primary CTA, and editable extras for each `template_id` (`clinic` | `service_msme` | `retail_cafe_salon`):
- `clinic`: `{ doctorName?, specialization?, registrationNote?, slotOptions?: string[], emergencyDisclaimer: true }`
- `service_msme`: `{ serviceAreas?: string, quotePromptEn?, quotePromptMl?, showPortfolioFirst: true, defaultAskForQuote: true }`
- `retail_cafe_salon`: `{ offerBanner?: { enabled: boolean, badgeEn?, badgeMl?, titleEn?, titleMl?, code?, validUntil?, whatsappText? }, highlightReviewBooster: true, showInstagramCard: true }`

Switching `template_id` preserves all shared profile fields, services, gallery photos, UPI details, and leads.

### Security & Reliability Rules
- **Row-Level Security (RLS):**
  - Public can `SELECT` published `businesses`, active `services`, `gallery_photos`, and `qr_codes`.
  - Public can only `INSERT` into `enquiries` and `analytics_events` (rate-limited + Zod-validated via API route).
  - Owners can read/update/delete only rows where `owner_id = auth.uid()`.
- **Store-first enquiry pipeline:** `POST /api/enquiries` validates input → inserts into `enquiries` (returns `201`) → triggers optional email notification asynchronously (failure does *not* fail the request) → returns prefilled `wa.me` link so the customer can also ping the clinic directly.
- **Reserved slugs blocklist:** `login`, `onboarding`, `dashboard`, `builder`, `q`, `api`, `admin`, `privacy`, `terms`, `en`, `ml`, `static`, `assets`.

---

## 5. Implementation Phases

### Phase 1 — Foundation & Public Mini-Website (Weeks 1–1.5)
- Scaffold Next.js (App Router, TypeScript, Tailwind CSS) project in this workspace.
- Set up site config, template registry (`src/config/templates.ts`), `Noto Sans` + `Noto Sans Malayalam` fonts, and typed `en`/`ml` i18n dictionaries.
- Create Supabase SQL migration schema + RLS policies + seed script with **3 realistic Thrissur demo profiles** (1 Dental/Skin Clinic, 1 Interior Designer / AC Service, 1 Cafe / Salon).
- Build composable server-rendered `/[slug]` public page supporting all 3 templates (Portfolio + Instant WhatsApp Quote + UPI for MSMEs; Festival Offer Banner + 1-Tap Google Review Booster + Instagram/Catalog for Retail/Cafes/Salons; Appointment Request + Timings + UPI for Clinics) and `/q/[shortCode]` dynamic redirector.
- Add client-side image compression utility (WebP) and QR/UPI generation helpers.

### Phase 2 — Auth & Mobile-Responsive Profile Builder (Weeks 1.5–3)
- Build pluggable auth layer (OTP interface + magic link / dev bypass for fast pilot demos).
- Build 3-step `/onboarding` wizard with **Template Picker** (under 10 min target on mobile).
- Build `/dashboard/builder` with **mobile Edit/Preview tabs**, **desktop side-by-side live phone preview**, live template switcher, and context-aware **Template Extras** tab (Clinic slots / MSME Quote prompt / Festival Offer Banner).
- Build services & photo portfolio manager (add/edit/delete/reorder, captions, price vs "Ask for quote", bilingual inputs).
- Build UPI QR uploader + `upi://pay` generator.
- Build `/dashboard/qr` with downloadable PNG, SVG, and printable desk standee layout (including a **Google Review Booster** standee option for clinics & salons/cafes).

### Phase 3 — Enquiries, Notifications, PWA & Data Controls (Weeks 3–4 / P0 Complete)
- Wire `POST /api/enquiries` (DB-first persistence, honeypot + rate limit, optional email alert, click-to-chat WhatsApp handoff).
- Build `/dashboard/leads` inbox view.
- Build `/dashboard/settings` with JSON/CSV export and full account/data deletion.
- Add PWA manifest, icons, `/privacy`, `/terms`, Open Graph tags (so WhatsApp link previews show clinic logo & name!).
- Test on narrow mobile viewport (360px), Malayalam rendering, slow 3G/4G throttling, and Lighthouse mobile score.

### Phase 4 — P1 Workflow Lock-in (Weeks 5–8)
- Lead status workflow (`new` / `contacted` / `won` / `lost`) + owner notes.
- Prefilled WhatsApp quote & appointment confirmation templates (English & Malayalam).
- One-tap Google Review prompt + printable Review QR mode.
- First-party analytics dashboard (weekly views, QR scans, button taps, enquiries).
- Clinic appointment-request polish (preferred date/time slot chips).

---

## 6. Verification Plan (MVP)
- **Type-check & build:** `npm run build` / `tsc --noEmit` clean with zero errors.
- **Template verification:** Verify all 3 demo profiles render their distinct sections/CTAs (`clinic`, `service_msme`, `retail_cafe_salon`) and test switching a profile's template inside `/dashboard/builder` without losing existing data.
- **Responsive check:** Verify 360px, 390px, 768px, and 1280px viewports across `/[slug]`, `/onboarding`, `/dashboard/builder`, `/dashboard/qr`, and `/dashboard/leads`.
- **Bilingual check:** Toggle `EN` ↔ `ML` on both builder and public page; verify zero untranslated keys and clean Malayalam line-height/wrapping.
- **Dynamic QR check:** Edit a business's name, template, and slug; confirm the *original* `/q/[shortCode]` still redirects to the updated page without changing the QR.
- **Enquiry durability check:** Submit enquiry with email/notification disabled → confirm row is still saved in DB and prefilled WhatsApp link renders (including Instant WhatsApp Quote prefill on Template 2).
- **UPI QR check:** Verify both uploaded QR image and generated `upi://pay?pa=...&pn=...&cu=INR` URI encode valid UPI parameters.
- **Export/delete check:** Confirm data export downloads complete profile + enquiries and deletion removes DB records cleanly.

---

## 7. Ready-to-Build Defaults

Unless you want to change these, I'll scaffold with:
1. **Database:** Local JSON/in-memory seed repository (works immediately with zero external accounts) **plus** production-ready Supabase SQL migrations & RLS policies.
2. **Working brand name:** Configurable placeholder (`LinkVeda`, easily swapped in `src/config/site.ts`).
3. **Auth:** Email/phone dev login behind a clean OTP adapter interface so we can plug in MSG91/Supabase Phone OTP once DLT approval is ready.
