# Backend Architecture, Security Audit & Hosting Plan

## 1. How the Admin & User Backend Currently Works

```mermaid
flowchart LR
  Public["Public Visitor (/[slug], /q/[shortCode])"] -->|GET| SSR["Next.js SSR Pages"]
  Public -->|POST /api/enquiries| EnqAPI["Enquiry API (DB-first + wa.me)"]
  Public -->|POST /api/events| EvtAPI["Analytics Beacon"]
  Owner["Owner / Admin (/dashboard/*)"] -->|OTP Login| Auth["Signed HttpOnly Cookie (lv_session)"]
  Auth -->|PATCH/PUT/DELETE| BizAPI["Business / Services / Gallery / Leads APIs"]
  BizAPI --> Store["src/lib/store.ts (Local JSON Pilot Store)"]
  EnqAPI --> Store
  EvtAPI --> Store
  BizAPI -->|Production target| Supa["Supabase Postgres + RLS + Storage"]
```

- **Roles (`owner` vs `admin`):**
  - Every `UserAccount` has a `role` (`owner` or `admin`).
  - `owner` can only view/edit/export/delete businesses where `business.ownerId === session.userId`.
  - `admin` (founder concierge mode) can view/manage all profiles across owners — **in production**, `admin` is granted **only** if the verified phone number is explicitly listed in the `ADMIN_PHONES` environment variable.
  - All 3 demo profiles currently belong to `user-demo-owner` (`role: "owner"`), so no default admin backdoor is needed.
- **Authentication & Sessions (`src/lib/auth.ts`):**
  - Cookie-based (`lv_session`), `HttpOnly`, `SameSite=Lax`, `Secure` in production, signed with HMAC-SHA256 using `SESSION_SECRET`, 14-day expiry.
  - OTP flow runs through the pluggable `OtpProvider` interface (`/api/auth/send-otp` → `/api/auth/verify-otp`).
- **Storage & Uploads:**
  - **Local pilot mode:** Atomic writes to `data/store.json` (write `.tmp` → rename) and compressed WebP images in `public/uploads/`.
  - **Production target:** Ready-to-apply PostgreSQL schema with Row-Level Security in [0001_initial_schema.sql](file:///c:/Users/Thams/programs/Business%20profil/supabase/migrations/0001_initial_schema.sql).
- **Dynamic QR & Leads:**
  - `/q/[shortCode]` performs a `302` redirect to `/${slug}?src=qr` and logs a `qr_scan` event.
  - Enquiries are saved **before** generating the prefilled `https://wa.me/...` link, so leads are never lost.

---

## 2. Vulnerabilities & Backdoors Found and Fixed

| Severity | Finding | Fix Applied |
| --- | --- | --- |
| **Critical** | Hardcoded OTP backdoor (`"123456"`) + `devHint` exposed in JSON + seeded `role: "admin"` account | Replaced with **CSPRNG 6-digit OTP**, `scrypt` hashed, 5-min expiry, 5-attempt lockout, single-use deletion. Disabled completely when `NODE_ENV=production` (returns `503` until real SMS provider is wired). Removed hardcoded `"admin"` from seed user and added `ADMIN_PHONES` env allowlist. |
| **High** | Hardcoded `SESSION_SECRET` fallback + `crypto.timingSafeEqual` crash on mismatched lengths | Production now fails closed if `SESSION_SECRET` (<32 chars) is missing. Dev uses ephemeral CSPRNG secret. Byte lengths checked before `timingSafeEqual`. Cookie payload schema strictly validated. |
| **High** | Open redirect via `/login?next=https://evil.com` or `//evil.com` | Added `safeRedirectPath()` requiring a single leading `/`, no `//`, `\`, or control chars. |
| **High** | Unsafe URL handling (`//evil.com`, `data:image/svg+xml` in `<a href>`) | Split `safeHref()` (strict `http:`/`https:`/single-slash relative) from `safeImageSrc()`. Added strict Zod URL & UPI ID validation. |
| **High** | Cross-tenant ID collision in `replaceServices` / `replaceGallery` | Client-supplied IDs are now preserved **only** if that ID already belongs to the target `businessId`. |
| **High** | `/api/upload` trusted client `Content-Type` header | Added real **binary magic-byte sniffing** (`PNG`, `JPEG`, `WebP`) in `detectImageType()`, per-user rate limiting, canonical file extension, path containment check, and `nosniff`. |
| **Medium** | CSV/Excel formula injection in `/api/businesses/[id]/export?format=csv` | Added `safeCsvCell()` prefixing `=`, `+`, `-`, `@`, `\t`, `\r` with `'`, plus sanitized filename slug. |
| **Medium** | Unbounded `/api/qr` open generator + unsandboxed SVG response | Restricted payload to `upi://pay?...` and `http(s)://` URLs, added rate limit, `X-Content-Type-Options: nosniff`, and `Content-Security-Policy: default-src 'none'; sandbox`. |
| **Medium** | Missing CSRF protection on mutating authenticated API routes | Added `checkSameOrigin()` checking `Origin` vs `Host` on all `POST`/`PUT`/`PATCH`/`DELETE` routes (`/auth/*`, `/upload`, `/businesses/*`). |
| **Medium** | Analytics spam & unbounded in-memory rate-limit map | Added bounded sliding-window rate limiter (`MAX_BUCKETS = 5000`), verified `businessId` exists before logging events, capped non-admin profiles at 5 per owner. |
| **Medium** | Missing HTTP security headers & framework fingerprint | Set `poweredByHeader: false`, added `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control`, and sandbox CSP on `/uploads/*`. |
| **Medium** | Orphaned local uploads on profile deletion | `deleteBusiness()` now safely unlinks unreferenced files inside `public/uploads/` with path containment checks. |
| **Low** | Missing strict validation on `/q/[shortCode]` & redundant WhatsApp share URL `.replace()` | Added `shortCode` regex + slug verification before redirect; cleaned up share link helper. |

### Remaining Items Before Going Live (Requires External Services)
1. **Replace in-memory rate limiter with Redis (Upstash)** when deploying to serverless (multiple instances don't share RAM).
2. **Plug in a real SMS/WhatsApp OTP provider** (MSG91 / Supabase Phone Auth) after Indian TRAI DLT registration.
3. **Migrate storage from `data/store.json` & `public/uploads/`** to **Supabase Postgres + Storage** so data survives serverless deployments and scales horizontally.
4. **Add automated backups & error monitoring** (Sentry + Supabase daily backups).

---

## 3. Recommended Hosting Plan (Frontend + Backend)

Optimized for **low latency in Kerala**, **simple ops**, and the PRD's **₹15,000–₹25,000 12-week pilot budget**.

### Option A — Recommended Managed Stack (Fastest Launch, Zero DevOps)

| Layer | Provider & Region | Pilot Tier / Est. Cost | Why |
| --- | --- | --- | --- |
| **Domain + DNS + WAF** | Cloudflare Registrar / DNS + `.in` domain | ₹500–₹1,000 / year (+ Free WAF/SSL) | Free HTTPS, DDoS protection, bot blocking, edge WAF rate rules |
| **Frontend + SSR + API** | **Vercel** (Mumbai `bom1` region) | Free (pilot testing) / ~$20 mo (Pro for commercial scale) | Native Next.js App Router support, instant previews, CDN |
| **Database** | **Supabase PostgreSQL** (Mumbai `ap-south-1`) | Free (500 MB) → $25/mo Pro when scaling | Matches PRD budget, built-in RLS, point-in-time backups |
| **File Storage (Images)** | **Supabase Storage** (`profile-assets` bucket) | Free (1 GB — fits ~6,000+ compressed WebP photos) | Replaces ephemeral local `public/uploads/` |
| **Rate Limiting** | **Upstash Redis** (Mumbai / Singapore) | Free tier (10k commands/day) | Shared rate limiting across serverless instances |
| **SMS / OTP (India)** | **MSG91** (DLT required) or **WhatsApp Business OTP** | ~₹0.15–₹0.25/SMS (~₹1,000–₹2,000 pilot budget) | Reliable Indian delivery to Airtel/Jio/Vi |
| **Email Alerts** | **Resend** (optional lead backup alert) | Free (3,000 emails/mo) | Secondary alert if owner misses WhatsApp |
| **Monitoring** | **Sentry** + **UptimeRobot** | Free tiers | Instant alerts on API crashes or downtime |

### Option B — Flat-Cost Single VPS Alternative (Best at 25–200+ Paying Clinics)
- **Provider:** Hetzner / DigitalOcean Bangalore (`BLR1`) / AWS Lightsail Mumbai (`ap-south-1`) — **~₹500–₹1,000/month** (2 vCPU, 2–4 GB RAM).
- **Stack:** Docker Compose running Next.js (`next start`), PostgreSQL (with automated daily `pg_dump` to Cloudflare R2 / S3), and **Caddy** reverse proxy for automatic Let's Encrypt HTTPS.
- **Pros:** Predictable flat Indian-scale bill, persistent disk, zero Vercel commercial-tier surprise costs, in-memory rate limits work cleanly on a single node.
- **Cons:** You manage OS updates, firewall (`ufw`), SSH keys, and backups.

### Production Go-Live Checklist
1. Generate a strong secret and set env vars (see [`.env.example`](file:///c:/Users/Thams/programs/Business%20profil/.env.example)):
   - `SESSION_SECRET` (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
   - `NEXT_PUBLIC_SITE_URL=https://yourdomain.in`
   - `ADMIN_PHONES=+91XXXXXXXXXX`
   - Supabase keys (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)
2. Run [0001_initial_schema.sql](file:///c:/Users/Thams/programs/Business%20profil/supabase/migrations/0001_initial_schema.sql) in Supabase SQL Editor and verify RLS is enabled on all 6 tables.
3. Create public Supabase Storage bucket `profile-assets` (restrict MIME types to `image/webp, image/png, image/jpeg`, max size `2 MB`).
4. Complete Indian TRAI DLT registration for SMS sender ID + OTP template, then plug MSG91 into `src/lib/auth.ts`.
5. Configure Cloudflare WAF rate limits on `/api/auth/*`, `/api/enquiries`, `/api/events`, and `/api/qr`.
6. Turn on **Always Use HTTPS** + **HSTS** in Cloudflare/Vercel (never serve session cookies over plain HTTP).
7. Run a final test with 1 clinic on a real Thrissur 4G phone: scan standee QR → submit enquiry → confirm DB row + WhatsApp reply → verify export/delete.
