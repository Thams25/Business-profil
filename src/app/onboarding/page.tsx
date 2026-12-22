"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Plus,
  Sparkles,
  Stethoscope,
  Trash2,
  Wrench,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { TEMPLATE_LIST } from "@/config/templates";
import { cn, slugifyName } from "@/lib/utils";
import type { Lang, TemplateId } from "@/types/profile";

const TEMPLATE_ICONS = {
  clinic: Stethoscope,
  service_msme: Wrench,
  retail_cafe_salon: Sparkles,
};

interface DraftService {
  nameEn: string;
  price: string;
  askForQuote: boolean;
}

function OnboardingWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetTemplate = searchParams.get("template") as TemplateId | null;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Step 1
  const [templateId, setTemplateId] = useState<TemplateId>(
    presetTemplate && ["clinic", "service_msme", "retail_cafe_salon"].includes(presetTemplate)
      ? presetTemplate
      : "clinic"
  );
  const [defaultLang, setDefaultLang] = useState<Lang>("en");
  const [nameEn, setNameEn] = useState("");
  const [nameMl, setNameMl] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [slugStatus, setSlugStatus] = useState<{ checking: boolean; available: boolean; error: string }>({
    checking: false,
    available: true,
    error: "",
  });
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  // Step 2
  const [addressEn, setAddressEn] = useState("");
  const [mapsUrl, setMapsUrl] = useState("");
  const [upiId, setUpiId] = useState("");
  const [googleReviewUrl, setGoogleReviewUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [serviceAreasEn, setServiceAreasEn] = useState("Thrissur & nearby towns");
  const [offerTitleEn, setOfferTitleEn] = useState("Flat 15% off on your first visit");

  // Step 3
  const [services, setServices] = useState<DraftService[]>([
    { nameEn: "", price: "", askForQuote: templateId === "service_msme" },
  ]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!data.user) {
          router.replace(`/login?next=${encodeURIComponent(`/onboarding${presetTemplate ? `?template=${presetTemplate}` : ""}`)}`);
        } else {
          // Only prefill phone fields when user.phone is actually a phone number (never an email!)
          const rawPhone = typeof data.user.phone === "string" ? data.user.phone.trim() : "";
          const looksLikePhone = rawPhone.length > 0 && !rawPhone.includes("@") && rawPhone.replace(/\D/g, "").length >= 10;
          if (looksLikePhone) {
            setPhone((prev) => prev || rawPhone);
            setWhatsapp((prev) => prev || rawPhone);
          }
          setCheckingAuth(false);
        }
      })
      .catch(() => router.replace("/login?next=/onboarding"));
  }, [router, presetTemplate]);

  useEffect(() => {
    if (!slugEdited && nameEn) {
      setSlug(slugifyName(nameEn));
    }
  }, [nameEn, slugEdited]);

  useEffect(() => {
    if (!slug || slug.length < 3) return;
    const timer = setTimeout(async () => {
      setSlugStatus({ checking: true, available: true, error: "" });
      try {
        const res = await fetch(`/api/slug-check?slug=${encodeURIComponent(slug)}`);
        const data = await res.json();
        setSlugStatus({ checking: false, available: data.available, error: data.error || "" });
      } catch {
        setSlugStatus({ checking: false, available: true, error: "" });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [slug]);

  const handlePublish = async () => {
    setError("");
    setSubmitting(true);
    try {
      const cleanedServices = services
        .filter((s) => s.nameEn.trim())
        .map((s) => ({
          nameEn: s.nameEn.trim(),
          priceInr: s.askForQuote || !s.price ? null : Math.max(0, Math.round(Number(s.price))),
          askForQuote: s.askForQuote,
        }));

      const digitsPhone = phone.replace(/\D/g, "");
      const digitsWa = (whatsapp || phone).replace(/\D/g, "");
      if (phone.includes("@") || digitsPhone.length < 10 || digitsPhone.length > 15) {
        setStep(1);
        throw new Error("Call Phone must be a valid 10–15 digit phone number.");
      }
      if ((whatsapp || phone).includes("@") || digitsWa.length < 10 || digitsWa.length > 15) {
        setStep(1);
        throw new Error("WhatsApp Number must be a valid 10–15 digit phone number.");
      }

      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId,
          defaultLang,
          nameEn: nameEn.trim(),
          nameMl: nameMl.trim(),
          phone: phone.trim(),
          whatsapp: (whatsapp || phone).trim(),
          slug: slug.trim().toLowerCase(),
          addressEn: addressEn.trim(),
          mapsUrl: mapsUrl.trim(),
          upiId: upiId.trim(),
          googleReviewUrl: googleReviewUrl.trim(),
          instagramUrl: instagramUrl.trim(),
          doctorName: doctorName.trim(),
          serviceAreasEn: serviceAreasEn.trim(),
          offerTitleEn: offerTitleEn.trim(),
          firstServices: cleanedServices,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create profile");
      router.push(`/dashboard/qr?business=${data.business.id}&welcome=1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not publish profile");
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Checking session…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
          <span className="text-xs font-semibold text-slate-500">Step {step} of 3</span>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={cn(
                "h-1.5 rounded-full transition-colors",
                n <= step ? "bg-emerald-600" : "bg-slate-200"
              )}
            />
          ))}
        </div>

        <div className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-soft sm:p-7">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                  Choose your template &amp; basics
                </h1>
                <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                  Set up your mini-website in under 10 minutes. You can switch templates anytime.
                </p>
              </div>

              {/* Template Picker */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {TEMPLATE_LIST.map((tpl) => {
                  const Icon = TEMPLATE_ICONS[tpl.id];
                  const active = templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={cn(
                        "relative flex flex-col rounded-2xl border-2 p-3.5 text-left transition",
                        active
                          ? "border-emerald-600 bg-emerald-50/50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      {active && (
                        <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: tpl.defaultAccent }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <p className="mt-2.5 text-xs font-extrabold text-slate-900">
                        {tpl.nameEn}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-slate-600">
                        {tpl.badgeEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Business Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder={
                      templateId === "clinic"
                        ? "e.g., Sree Krishna Skin Clinic"
                        : templateId === "service_msme"
                        ? "e.g., Kochi Cool AC Service"
                        : "e.g., Velvet Touch Salon"
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    ബിസിനസ് പേര് (Malayalam, optional)
                  </label>
                  <input
                    type="text"
                    value={nameMl}
                    onChange={(e) => setNameMl(e.target.value)}
                    placeholder="മലയാളത്തിൽ പേര്"
                    className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Short Page Link *
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-emerald-600 focus-within:bg-white">
                  <span className="text-xs font-semibold text-slate-400">
                    {SITE_CONFIG.domainLabel}/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlugEdited(true);
                      setSlug(slugifyName(e.target.value));
                    }}
                    placeholder="your-business"
                    className="w-full bg-transparent py-2.5 pl-0.5 text-sm font-semibold text-slate-900 outline-none"
                  />
                  {slug && !slugStatus.checking && (
                    slugStatus.available ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <span className="shrink-0 text-[11px] font-semibold text-rose-600">Taken</span>
                    )
                  )}
                </div>
                {slugStatus.error && (
                  <p className="mt-1 text-[11px] text-rose-600">{slugStatus.error}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Call Phone *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98470 00000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    WhatsApp Number *
                  </label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="+91 98470 00000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Default page language:</span>
                {(["en", "ml"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setDefaultLang(l)}
                    className={cn(
                      "rounded-lg px-3 py-1 text-xs font-bold transition",
                      defaultLang === l
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    )}
                  >
                    {l === "en" ? "English" : "മലയാളം"}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={
                  !nameEn.trim() ||
                  !slug ||
                  !slugStatus.available ||
                  phone.includes("@") ||
                  phone.replace(/\D/g, "").length < 10
                }
                onClick={() => {
                  setError("");
                  setStep(2);
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-50"
              >
                Next: Location &amp; Template Setup
                <ArrowRight className="h-4 w-4" />
              </button>
              {phone.trim().length > 0 && (phone.includes("@") || phone.replace(/\D/g, "").length < 10) && (
                <p className="text-xs font-semibold text-rose-600">
                  Enter a valid 10–15 digit mobile number (e.g., +91 98470 00000).
                </p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Location, UPI &amp; highlights
                </h1>
                <p className="mt-1 text-xs text-slate-600">
                  All fields here are optional — you can refine them later in the builder.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Address
                </label>
                <input
                  type="text"
                  value={addressEn}
                  onChange={(e) => setAddressEn(e.target.value)}
                  placeholder="e.g., East Fort Junction, Thrissur"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    UPI ID (auto-generates QR)
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okaxis"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Google Maps Link
                  </label>
                  <input
                    type="url"
                    value={mapsUrl}
                    onChange={(e) => setMapsUrl(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              </div>

              {/* Template-specific quick field */}
              {templateId === "clinic" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Consulting Doctor Name
                  </label>
                  <input
                    type="text"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="e.g., Dr. Ananya Nair, MDS"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              )}

              {templateId === "service_msme" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Service Areas Covered
                  </label>
                  <input
                    type="text"
                    value={serviceAreasEn}
                    onChange={(e) => setServiceAreasEn(e.target.value)}
                    placeholder="Thrissur, Irinjalakuda, Chalakudy"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              )}

              {templateId === "retail_cafe_salon" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Festival Offer Headline
                    </label>
                    <input
                      type="text"
                      value={offerTitleEn}
                      onChange={(e) => setOfferTitleEn(e.target.value)}
                      placeholder="Flat 15% off this week!"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Instagram URL
                    </label>
                    <input
                      type="url"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Google Review Link (for 1-tap reviews)
                </label>
                <input
                  type="url"
                  value={googleReviewUrl}
                  onChange={(e) => setGoogleReviewUrl(e.target.value)}
                  placeholder="https://g.page/r/.../review"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800"
                >
                  Next: Add First Services
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">
                  Add 1–3 services or items
                </h1>
                <p className="mt-1 text-xs text-slate-600">
                  Leave price blank or toggle &ldquo;Ask for quote&rdquo; for custom projects.
                </p>
              </div>

              <div className="space-y-2.5">
                {services.map((srv, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={srv.nameEn}
                        onChange={(e) => {
                          const next = [...services];
                          next[idx].nameEn = e.target.value;
                          setServices(next);
                        }}
                        placeholder={`Service / item #${idx + 1}`}
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                      {services.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setServices(services.filter((_, i) => i !== idx))}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        disabled={srv.askForQuote}
                        value={srv.price}
                        onChange={(e) => {
                          const next = [...services];
                          next[idx].price = e.target.value;
                          setServices(next);
                        }}
                        placeholder="Price (₹)"
                        className="w-36 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none disabled:opacity-50"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={srv.askForQuote}
                          onChange={(e) => {
                            const next = [...services];
                            next[idx].askForQuote = e.target.checked;
                            setServices(next);
                          }}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                        />
                        Ask for quote
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              {services.length < 6 && (
                <button
                  type="button"
                  onClick={() =>
                    setServices([
                      ...services,
                      { nameEn: "", price: "", askForQuote: templateId === "service_msme" },
                    ])
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add another item
                </button>
              )}

              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handlePublish}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submitting ? "Publishing…" : "Publish & Get QR Code"}
                  <CheckCircle2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading…</div>}>
      <OnboardingWizard />
    </Suspense>
  );
}
