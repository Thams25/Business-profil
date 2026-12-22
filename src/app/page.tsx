import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Wrench,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { TEMPLATE_LIST } from "@/config/templates";

const TEMPLATE_ICONS = {
  clinic: Stethoscope,
  service_msme: Wrench,
  retail_cafe_salon: Sparkles,
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-sm font-extrabold text-white shadow-sm">
              LV
            </span>
            <div className="leading-tight">
              <p className="text-sm font-extrabold tracking-tight text-slate-900">
                {SITE_CONFIG.name}
              </p>
              <p className="text-[10px] font-medium text-slate-500">
                {SITE_CONFIG.pilotDistrict}, Kerala
              </p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/directory"
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
            >
              Listed Business
            </Link>
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:text-sm"
            >
              Sign in
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-800 sm:px-4 sm:text-sm"
            >
              Build Profile
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-amber-100/50 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <Globe className="h-3.5 w-3.5" />
              Bilingual Malayalam + English · Mobile-first
            </span>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
              A mini-website &amp; WhatsApp lead engine for Kerala businesses
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Share one dynamic QR code and link on your desk standee or WhatsApp.
              Show services &amp; portfolio, capture every enquiry, boost Google reviews,
              and accept UPI payments — set up in under 10 minutes.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/onboarding"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white shadow-soft transition hover:bg-emerald-800 sm:w-auto"
              >
                Create your page free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/directory"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 sm:w-auto"
              >
                Listed Business
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Pilot rate: <strong className="text-slate-700">₹{SITE_CONFIG.pilotPriceInr}/year</strong>{" "}
              (regular ₹{SITE_CONFIG.regularPriceInr}/year) · No app download needed
            </p>
          </div>
        </div>
      </section>

      {/* 3 Composable Templates Showcase */}
      <section id="templates" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              3 Purpose-Built Templates
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Pick the layout built for your business
            </h2>
          </div>
          <p className="text-xs text-slate-500 sm:text-sm">
            Switch templates anytime inside the builder without losing your data.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {TEMPLATE_LIST.map((tpl) => {
            const Icon = TEMPLATE_ICONS[tpl.id];
            return (
              <article
                key={tpl.id}
                className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-sm"
                    style={{ backgroundColor: tpl.defaultAccent }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                    {tpl.badgeEn}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                  {tpl.nameEn}
                </h3>
                <p className="lang-ml mt-0.5 text-xs font-medium text-slate-500">
                  {tpl.nameMl}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {tpl.shortEn}
                </p>
                <ul className="mt-4 flex-1 space-y-2">
                  {tpl.highlightsEn.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs font-medium text-slate-700"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: tpl.defaultAccent }}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                  <strong>Best for:</strong> {tpl.examplesEn}
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <Link
                    href={`/${tpl.demoSlug}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50"
                  >
                    Live Demo
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href={`/onboarding?template=${tpl.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                    style={{ backgroundColor: tpl.defaultAccent }}
                  >
                    Use Template
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Core Value Pillars */}
      <section className="border-t border-slate-200/80 bg-white py-12">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {[
            {
              icon: QrCode,
              title: "Permanent Dynamic QR",
              desc: "Update prices, photos or even your link slug — printed desk standees never break.",
            },
            {
              icon: MessageCircle,
              title: "WhatsApp-First Leads",
              desc: "Every enquiry is saved in your dashboard first, then opens a ready WhatsApp reply.",
            },
            {
              icon: Star,
              title: "Google Review Booster",
              desc: "Turn happy walk-in customers into 5-star Google reviews in a single tap.",
            },
            {
              icon: ShieldCheck,
              title: "DPDP-Friendly & Fast",
              desc: "Lightweight pages (<3s on 4G), minimal data, export or delete anytime.",
            },
          ].map((feat) => (
            <div key={feat.title} className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
              <feat.icon className="h-6 w-6 text-emerald-700" />
              <h3 className="mt-3 text-sm font-bold text-slate-900">{feat.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
        <p className="font-semibold text-slate-700">
          {SITE_CONFIG.name} · Built for local businesses in Thrissur &amp; across Kerala
        </p>
        <div className="mt-2 flex items-center justify-center gap-4">
          <Link href="/directory" className="hover:text-slate-800 hover:underline">
            Listed Business
          </Link>
          <Link href="/dashboard" className="hover:text-slate-800 hover:underline">
            Owner Dashboard
          </Link>
          <Link href="/privacy" className="hover:text-slate-800 hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-slate-800 hover:underline">
            Terms
          </Link>
        </div>
      </footer>
    </div>
  );
}
