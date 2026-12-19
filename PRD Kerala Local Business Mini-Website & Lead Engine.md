# PRD: Kerala Local Business Mini-Website & Lead Engine

**Status:** Draft v0.1 · **Owner:** Founder · **Target:** 8–12 week pilot

## 1. Overview

A mobile-first, bilingual (Malayalam/English) “mini-website” for small Kerala businesses, shared through a dynamic QR code and WhatsApp. It goes beyond a digital business card: it shows the business’s services or catalog, collects enquiries, triggers WhatsApp quotes, prompts Google reviews, and displays a UPI payment QR. The profile is the front end; the product’s value is the enquiry and follow-up workflow behind it.

**One-line pitch:** A ready-to-share business page plus enquiry tools for local shops, clinics and service providers, set up in under 10 minutes and run from WhatsApp.

## 2. Problem

Small businesses in Kerala usually run on a mix of WhatsApp Business, Google Business Profile, a UPI QR sticker and word of mouth. These tools are fragmented: customers get different links in different places, enquiries get lost in chats, and owners rarely ask for reviews or track where customers come from.

**Assumptions to validate (not yet proven):**

- Owners find it hard to present services and prices in one shareable place.
- Owners would pay for a tool that turns enquiries into tracked leads.
- Malayalam-first setup lowers the barrier compared with English-only tools.

## 3. Target Users

**Primary buyer/user:** Owner-operators of micro and small businesses with a smartphone and a WhatsApp number.

**Pilot vertical and district:**

- **District:** Thrissur, the founder’s home base, with dense commercial areas (Swaraj Round, East Fort, Punkunnam, Kokkala).
- **Vertical:** private clinics and independent doctors (dental, skin, Ayurveda, diagnostics).
- **Fallback vertical:** real estate brokers and construction contractors.
- **Why clinics (hypothesis):** strong local competition for Google reviews, little time to maintain a website, and a reception desk where one QR standee can show timings, location, WhatsApp booking and a review link.

**Secondary users:** Customers who scan the QR or open the link and want to contact, book, pay or review.

**Channel partners (later):** Print shops, signage makers and trade associations that can resell or bundle the product.

## 4. Goals and Success Metrics

| Goal | Metric | Pilot target |
| --- | --- | --- |
| Prove demand | Businesses that complete setup | 50 |
| Prove willingness to pay | Paying customers (or signed payment commitments) | 25–30 |
| Prove usage | Profiles with at least 5 customer interactions per month | 60% of active profiles |
| Prove retention | Paying customers still active after 2 months | 70% |
| Prove a channel | Print shops or associations that refer customers | 2 |

Targets are starting hypotheses; adjust after the first 10 setups.

## 5. Non-Goals (MVP)

- No physical NFC card inventory; optional standees are made to order by a local print shop
- No native iOS/Android app
- No full CRM, billing or inventory system
- No multi-vertical templates at launch
- No payment processing; the UPI QR only displays the owner’s own code

## 6. Core User Stories

**Business owner**

- I can create a profile in under 10 minutes from my phone, in Malayalam or English.
- I can add my services or products with photos and prices.
- I get a QR code and short link I can print, put on a shop door, or send on WhatsApp.
- I receive customer enquiries on WhatsApp and see them listed in a simple dashboard.
- I can send a customer a quote or reply using a ready template.
- I can ask happy customers for a Google review with one tap.

**Customer**

- I can open the page without installing anything and it loads fast on a slow connection.
- I can call, WhatsApp, get directions, or send an enquiry in one tap.
- I can pay through the UPI QR shown on the page.

## 7. Feature Scope

### P0 – MVP (weeks 1–4)

1. **Profile builder:** business name, logo, photos, about text, hours, location link, contact buttons (call, WhatsApp, map).
2. **Services/catalog section:** items with name, photo, price or “ask for quote”.
3. **Dynamic QR code and short link:** the QR stays the same if the owner edits the page.
4. **Enquiry form:** name, phone, message; saved to the owner’s dashboard and sent as a WhatsApp or email alert.
5. **UPI QR display:** owner uploads or generates a UPI QR for their own account.
6. **Bilingual interface:** Malayalam and English for both the builder and the public page.
7. **Mobile-first, lightweight pages** that work on low-end phones.

### P1 – Workflow lock-in (months 2–3)

1. **Lead list** with status (new, contacted, won, lost) and notes.
2. **WhatsApp quote templates** that prefill customer details.
3. **Google review prompt:** a link or QR that sends customers to the owner’s review page.
4. **Basic analytics:** page views, QR scans, button taps, enquiries by week.
5. **Vertical widgets** for the chosen pilot vertical (for example, appointment request for clinics or room enquiry for homestays).

### P2 – Distribution (months 4–6)

1. **White-label/reseller dashboard** so print shops can create and manage profiles for their customers.
2. **CSV export and webhook** for owners who use other tools.
3. **Wallet pass or NFC support**, only if customers ask for it.

## 8. Functional Requirements

- Profile pages load in under 3 seconds on a typical 4G connection (target; measure during pilot).
- Onboarding works entirely on mobile and needs only a phone number to start (OTP login).
- Owners can edit content without changing the QR code or link.
- Enquiries are never lost: stored in the database first, then notifications are sent.
- Owners can export or delete their data on request.

## 9. Technical Approach (suggested)

- **Front end:** responsive web app (PWA-ready); server-rendered public pages for speed and search visibility.
- **Back end:** a simple managed stack (hosted database, authentication by OTP, file storage for images).
- **Messaging:** start with click-to-chat WhatsApp links (no API cost). Evaluate the WhatsApp Business Platform later for automated messages, after checking current pricing and approval requirements.
- **QR codes:** generated server-side and pointing to a short redirect URL, so destinations can change.
- **Language:** store all interface text in translation files; have a native Malayalam speaker review wording.
- **Hosting:** low-cost cloud hosting with automatic backups.

## 10. Pricing Hypotheses (to test, not final)

- **Pilot price:** ₹1,499 per year as a founding-partner rate, against a planned regular price of ₹2,999 per year.
- **Add-on:** optional ₹500 for a custom acrylic QR or NFC desk standee.
- **Annual billing, not monthly:** clinic owners are expected to resist recurring ₹199 monthly plans and to churn when cards fail or auto-debit is declined; one UPI payment feels like a one-time utility expense.
- **Pilot revenue target:** 25–30 paying clinics in 12 weeks, or ₹37,500–₹45,000 in upfront payments.

Before setting prices, research what comparable Indian local-business tools charge and ask 10–15 prospects what they would pay. Prefer annual plans or UPI AutoPay to reduce churn.

## 11. Go-To-Market

1. **Founder-led sales for the first 25 customers (weeks 1–8):** no sales partner or reseller yet, so the founder hears unfiltered objections from Thrissur clinic owners (for example, whether Google review routing or WhatsApp appointment templates closes the deal).
2. **Manual-first onboarding:** personally build profiles for 10–20 clinics. Visit in person and speak Malayalam.
3. **QR placement:** give each clinic a QR standee for the reception desk; each one advertises the product.
4. **Partners from week 9:** once the pitch converts reliably, work with local offset and digital print shops (around Kokkala and Round South) and medical equipment or pharma reps who already visit clinics, at 30%–40% commission per sign-up.
5. **Referrals:** one free month for each referred business that pays.

## 12. Roadmap

| Phase | Timeline | Deliverable |
| --- | --- | --- |
| 0 | Week 0–1 | Interview 10–15 Thrissur clinic owners, build 5 manual profiles |
| 1 | Weeks 1–4 | P0 MVP live, first 20 profiles |
| 2 | Weeks 5–8 | P1 lead list, review prompts, analytics; ask for first payments |
| 3 | Weeks 9–12 | Decision checkpoint; first print-shop partner pilot |
| 4 | Months 4–6 | P2 reseller dashboard; expand to a second district or vertical |

**Decision checkpoint (week 12):** continue if at least 25 customers are paying and retention looks healthy; otherwise change vertical or stop.

## 13. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Owners prefer free tools (WhatsApp Business, Google Business Profile) | Position as the layer that ties them together; test paid value early with real payment commitments |
| Low willingness to pay | Narrow to one vertical, add vertical-specific widgets, test reseller channel |
| Small state market limits growth | Plan expansion to neighboring states and other Indian languages once the model works |
| Support burden from non-technical users | Manual onboarding at first; templates; short video guides in Malayalam |
| WhatsApp policy or cost changes | Start with click-to-chat; keep email and SMS as fallbacks |
| Data protection obligations | Collect minimal data; keep a clear privacy policy; review requirements under India’s data protection law before launch, especially for clinics |
| Healthcare sensitivity (if clinics chosen) | Avoid storing medical records; limit to appointment requests; get legal advice |

## 14. Decisions and Open Questions

1. **Pilot vertical and district:** decided. Private clinics in Thrissur (section 3).
2. **Price:** pilot hypothesis of ₹1,499 per year (section 10); validate with real payments.
3. **Sales approach:** decided. Founder-led for the first 25 customers; partners from week 9 (section 11).
4. **Brand name and domain:** open. Prefer a short, neutral English name of two syllables that is easy to spell over a phone call, so it can expand across South India. Candidates to check: TapGrid, CardKala, VibeCard, QRLoop, LinkVeda, PingCard. Verify live registrar availability first. Use a .in or .com domain (about ₹500–₹1,000 per year) and clean profile URLs such as brand.in/dr-menon.
5. **Budget and runway:** decided. ₹15,000–₹25,000 of cash for the 12-week pilot (table below).
6. **Second founder or freelance developer:** still open.

**12-week pilot budget (INR)**

| Expense | Estimated cost (₹) | Notes |
| --- | --- | --- |
| Domain and cloud hosting | 2,500–4,000 | .in domain plus Vercel, Supabase or Cloudflare free or starter tiers |
| WhatsApp / OTP API | 2,000–3,000 | Basic transactional messaging and login verification |
| Sample QR/NFC standees and cards | 3,000–5,000 | 10–15 demo units from a local Thrissur laser or print shop |
| Local travel and field sales | 4,000–6,000 | Fuel or auto within Thrissur and nearby hubs (Irinjalakuda, Chalakudy) |
| Contingency and miscellaneous | 3,500–7,000 | Design assets and payment gateway fees (Razorpay or Cashfree) |
| **Total cash burn** | **15,000–25,000** | At ₹1,499 per customer, about 10–17 paying customers cover it |

## 15. Next Steps

1. Interview 10–15 clinic owners in Thrissur this week.
2. Build five manual profiles to test the concept.
3. Start the P0 build with a simple stack.
4. Set the week-12 decision checkpoint and write down the stop criteria now.
