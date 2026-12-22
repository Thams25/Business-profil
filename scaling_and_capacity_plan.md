# Capacity Audit & Scaling Plan (1,000+ Stores & 10K+ Traffic)

Based on a review of the current codebase ([`src/app/[slug]/page.tsx`](file:///c:/Users/Thams/programs/Business%20profil/src/app/%5Bslug%5D/page.tsx), [`src/app/directory/page.tsx`](file:///c:/Users/Thams/programs/Business%20profil/src/app/directory/page.tsx), [`src/lib/db.ts`](file:///c:/Users/Thams/programs/Business%20profil/src/lib/db.ts), [`src/lib/security.ts`](file:///c:/Users/Thams/programs/Business%20profil/src/lib/security.ts), and [`src/app/api/qr/route.ts`](file:///c:/Users/Thams/programs/Business%20profil/src/app/api/qr/route.ts)).

---

## 1. Current Capacity & Smoothness Audit (As-Built on Free Tiers)

### Comfortable Capacity Right Now (Zero Code Changes)
- **Stores / Listings:** **~50–150 active stores** smoothly (ideal for your Thrissur pilot).
- **Monthly Traffic:** **~3,000–8,000 visits/month** comfortably (assuming ~4–5 compressed WebP photos viewed per visit).
- **Client Bundle Smoothness:** Very lightweight on 4G mobile (`/[slug]` is `121 kB` First Load JS; `/directory` is `114 kB`), with client-side WebP compression (`<150 KB` per photo) and `images: { unoptimized: true }` avoiding Vercel Image Optimization quota burn.

### Exact Bottlenecks Found in Current Code
1. **`/directory` loads every store & service into memory on every visit** ([`db.ts`](file:///c:/Users/Thams/programs/Business%20profil/src/lib/db.ts#L564-L600)):
   - [`directory/page.tsx`](file:///c:/Users/Thams/programs/Business%20profil/src/app/directory/page.tsx#L8) uses `export const dynamic = "force-dynamic"`.
   - `listPublishedDirectoryAsync()` runs `SELECT * FROM public.businesses WHERE is_published = true` + `SELECT business_id, name_en, name_ml FROM public.services WHERE is_active = true` with **no `LIMIT` and no pagination**.
   - **Impact at 1,000 stores:** ~5,000 service rows + 1,000 full `template_config` & `hours` JSONB blobs serialize into **1.5–3 MB of HTML/RSC payload per visit**. Typing in the search box will stutter on budget Android phones, and 10K `/directory` visits alone would consume ~15–30 GB of Vercel Fast Origin Transfer.
2. **Duplicate DB read + blocking write on every `/[slug]` load** ([`[slug]/page.tsx`](file:///c:/Users/Thams/programs/Business%20profil/src/app/%5Bslug%5D/page.tsx#L10-L43)):
   - `generateMetadata()` and `PublicProfilePage()` both call `getBusinessBySlugAsync(slug)` without React `cache()` (**2× queries** per visit).
   - `await recordAnalyticsEventAsync(...)` blocks SSR HTML streaming until the Neon `INSERT` finishes, and `force-dynamic` skips Vercel's Edge CDN completely.
3. **Neon Free cold-start wake lag (~0.5–1.5s):**
   - Neon's free compute auto-suspends after 5 minutes of inactivity. The first customer scanning a QR code after an idle gap hits a noticeable ~1s pause before the page renders.
4. **QR & Blob Transfer Limits under 10K+ Traffic:**
   - [`/api/qr`](file:///c:/Users/Thams/programs/Business%20profil/src/app/api/qr/route.ts) caches for only `3600s` (`1h`) without `s-maxage`, causing repeated serverless invocations.
   - Vercel Hobby Blob storage (~1 GB) & bandwidth (~10 GB/mo) will tighten right around **~800–1,000 photo-heavy stores** or **10K+ multi-photo visits/month**.
5. **Distributed Rate Limiting & Vercel Hobby Commercial Rule:**
   - [`security.ts`](file:///c:/Users/Thams/programs/Business%20profil/src/lib/security.ts#L9) uses an in-memory `Map` (each serverless lambda instance has its own separate RAM).
   - **Important:** Vercel's Hobby (free) tier is strictly for **non-commercial / personal** use — once you charge paying clinics/shops, you must upgrade to **Vercel Pro** (or self-host).

---

## 2. Scaling Plan: Reaching 1,000+ Stores & 10K–100K+ Monthly Traffic

### Phase A — Free Code Optimizations (5×–10× Capacity Boost, ₹0 Extra Cost)
Do these before spending anything on infrastructure:

1. **Paginate & Index `/directory` (Fixes the #1 1,000-store blocker):**
   - Move search & category filtering from client memory to **server-side Neon SQL** (`LIMIT 24 OFFSET ...`, `?q=...&filter=...&page=...`).
   - Add a **lightweight projection** (`DirectoryCardDTO` — only `id, slug, shortCode, nameEn, nameMl, category, taglineEn, addressEn, logoUrl, coverUrl, themeColor, hours, onlineStore.enabled`, omitting `about`, `templateConfig`, and unused JSON).
   - Enable PostgreSQL `pg_trgm` GIN index on `businesses` (`name_en`, `category`, `address_en`) & `services` (`name_en`) so searches across 1,000–50,000 stores execute in **<10 ms**.
   - Cache default `/directory` page 1 via ISR (`revalidate = 120`).
2. **Switch `/[slug]` to Edge ISR + Async Beacon:**
   - Wrap `getBusinessBySlugAsync(slug)` in React `cache()` so `generateMetadata()` and `PublicProfilePage()` share one query.
   - Change `force-dynamic` on `/[slug]` to **`export const revalidate = 300`** (5-minute Edge CDN cache) and call `revalidatePath(\`/\${slug}\`)` whenever an owner saves edits in `/api/businesses/[id]`, `/services`, or `/gallery`!
   - Move `page_view` recording out of SSR into a non-blocking client `navigator.sendBeacon("/api/events", ...)` (fires after page paint, ignores bots).
   - **Result:** Public pages load in **~30–80 ms from Vercel's Mumbai Edge**, completely unaffected by Neon cold starts!
3. **Edge-Cache `/api/qr` for 7 Days:**
   - Set `Cache-Control: public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400` on `/api/qr` so QR images serve straight from CDN.
4. **Analytics Table Retention / Rollup:**
   - `analytics_events` grows fastest (`10K visits ≈ 25K rows/mo`). Keep raw events for 90 days or aggregate into a daily `analytics_daily` summary table so Neon storage stays under 200 MB even at 1,000+ stores.

---

### Phase B — Recommended Infrastructure Upgrades (1,000+ Stores & 10K–50K Visits/mo)

| Component | Current (Pilot Free) | Upgrade for 1,000+ Stores / 10K+ Traffic | Est. Monthly Cost |
| --- | --- | --- | --- |
| **Hosting / SSR** | Vercel Hobby *(non-commercial)* | **Vercel Pro** (commercial license, 1 TB bandwidth, team/monitoring, Mumbai `bom1` functions) | ~$20 (~₹1,700) |
| **Database** | Neon Free *(5-min sleep, 0.5 GB)* | **Neon Launch** (always-warm option or faster scale, 10+ GB storage, point-in-time recovery backups) | ~$19 (~₹1,600) |
| **Image Storage** | Vercel Blob Free *(1 GB / 10 GB egress)* | **Cloudflare R2** (10 GB free, **₹0 egress/bandwidth fees**) *or* Vercel Blob Pro pay-as-you-go | ₹0–₹400 |
| **Rate Limit & WAF** | In-memory `Map` | **Cloudflare Free WAF** (custom domain proxy) + **Upstash Redis** free/pay-as-you-go | ₹0–₹300 |
| **Confirm Emails** | Optional Resend | **Resend Free** (3,000 emails/mo — plenty for 1,000 signups/mo) | ₹0 |

> **Unit economics check:** At your pilot price of **₹1,499/year** across **1,000 stores**, annual revenue is **₹14.99 lakh/year (~₹1.25 lakh/month)**, while this upgraded cloud stack costs roughly **₹3,500–₹4,000/month (~3% of revenue)**.

---

### Phase C — Alternative Flat-Cost Scale (50K–500K+ Visits/mo)
If bandwidth or serverless costs ever climb past ₹6,000/month:
- Move Next.js + PostgreSQL onto a **Mumbai/Bangalore VPS** (e.g., Hetzner/DigitalOcean/Lightsail 4 vCPU, 8 GB RAM — **~₹1,500–₹2,500/mo**) behind **Cloudflare CDN + Cloudflare R2** (for images).
- Zero per-invocation fees, flat billing, and persistent local/SSD caching.

---

## 3. Recommended Upgrade Roadmap

| Milestone | Trigger | Action |
| --- | --- | --- |
| **Now (0–50 stores)** | Thrissur Pilot | Stay on current stack; focus on clinic onboarding. |
| **First Paid Customers** | Charging ₹1,499/yr | Upgrade **Vercel Hobby → Vercel Pro** (commercial compliance) + put **Cloudflare DNS/WAF** in front of your `.in` domain. |
| **150+ Stores** | Directory gets long | Implement **Phase A** (`Directory` pagination + `pg_trgm` search + `/[slug]` ISR + `sendBeacon` analytics + `s-maxage` on QR). |
| **500–1,000+ Stores / 10K+ Visits** | Blob storage > 800 MB or Neon idle wakes | Upgrade **Neon Launch** + switch new uploads to **Cloudflare R2** (zero egress fees) + **Upstash Redis** rate limiting. |

---

If you'd like me to start implementing **Phase A** (server-side paginated `/directory` search + ISR edge caching for `/[slug]` + React `cache()` + `sendBeacon` analytics + `pg_trgm` SQL index), click **Proceed** or let me know!
