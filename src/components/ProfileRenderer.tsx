"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Stethoscope,
  X,
} from "lucide-react";
import { getAccentPreset, SITE_CONFIG } from "@/config/site";
import { pickLocalized, TEMPLATE_DEFINITIONS } from "@/config/templates";
import { DAY_ORDER, t } from "@/i18n/dictionaries";
import {
  buildUpiUri,
  buildWhatsappUrl,
  cleanPhone,
  cn,
  formatInr,
  formatTime12h,
  getOpenStatus,
  safeHref,
  safeImageSrc,
} from "@/lib/utils";
import type {
  AnalyticsEventType,
  BusinessProfile,
  GalleryPhoto,
  Lang,
  ServiceItem,
} from "@/types/profile";

interface ProfileRendererProps {
  business: BusinessProfile;
  services: ServiceItem[];
  gallery: GalleryPhoto[];
  initialLang?: Lang;
  previewMode?: boolean;
  source?: string;
  baseUrl?: string;
}

export function ProfileRenderer({
  business,
  services,
  gallery,
  initialLang,
  previewMode = false,
  source = "web",
  baseUrl,
}: ProfileRendererProps) {
  const [lang, setLang] = useState<Lang>(initialLang || business.defaultLang || "en");
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string>("");

  // Enquiry / appointment form state
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(
    business.templateConfig.clinic.slotOptions?.[0] || ""
  );
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedWaUrl, setSubmittedWaUrl] = useState("");

  // Quick quote state (Template 2)
  const [quoteService, setQuoteService] = useState("");
  const [quoteArea, setQuoteArea] = useState("");

  const copy = t(lang);
  const accent = getAccentPreset(business.themeColor);
  const tplDef = TEMPLATE_DEFINITIONS[business.templateId];
  const openStatus = useMemo(() => getOpenStatus(business.hours), [business.hours]);
  const activeServices = useMemo(() => services.filter((s) => s.isActive), [services]);

  const bizName = pickLocalized(business.nameEn, business.nameMl, lang);
  const tagline = pickLocalized(business.taglineEn, business.taglineMl, lang);
  const about = pickLocalized(business.aboutEn, business.aboutMl, lang);
  const address = pickLocalized(business.addressEn, business.addressMl, lang);
  const hoursNote = pickLocalized(business.hoursNoteEn, business.hoursNoteMl, lang);

  const upiUri = useMemo(
    () => buildUpiUri(business.upiId, business.nameEn, `Payment to ${business.nameEn}`),
    [business.upiId, business.nameEn]
  );

  const track = (eventType: AnalyticsEventType) => {
    if (previewMode) return;
    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId: business.id, eventType, source }),
    }).catch(() => {});
  };

  const handleCopy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const scrollToEnquiry = (serviceId?: string) => {
    if (serviceId) setSelectedServiceId(serviceId);
    const el = document.getElementById(previewMode ? "preview-enquiry" : "enquiry-section");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const waBase = buildWhatsappUrl(
    business.whatsapp || business.phone,
    lang === "ml"
      ? `നമസ്കാരം ${bizName}, നിങ്ങളുടെ പേജ് കണ്ടു. കൂടുതൽ വിവരങ്ങൾ അറിയാനാണ്.`
      : `Hi ${bizName}, I found your page and would like to enquire.`
  );

  const handleSubmitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      setSubmittedWaUrl(waBase);
      return;
    }
    setSubmitError("");
    setSubmitting(true);
    try {
      const chosen = activeServices.find((s) => s.id === selectedServiceId);
      const enquirySource =
        business.templateId === "clinic"
          ? "appointment"
          : business.templateId === "service_msme"
          ? "whatsapp_quote"
          : source === "qr"
          ? "qr"
          : "web";

      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessId: business.id,
          customerName: custName,
          customerPhone: custPhone,
          serviceId: chosen?.id || null,
          serviceName: chosen ? pickLocalized(chosen.nameEn, chosen.nameMl, "en") : "",
          preferredSlot: business.templateId === "clinic" ? selectedSlot : "",
          message,
          source: enquirySource,
          website: "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit");
      setSubmittedWaUrl(data.whatsappUrl || waBase);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save enquiry");
    } finally {
      setSubmitting(false);
    }
  };

  const offer = business.templateConfig.retail_cafe_salon.offerBanner;
  const clinicCfg = business.templateConfig.clinic;
  const msmeCfg = business.templateConfig.service_msme;
  const retailCfg = business.templateConfig.retail_cafe_salon;

  const renderSection = (key: (typeof tplDef.sectionOrder)[number]) => {
    switch (key) {
      case "offer_banner": {
        if (!offer.enabled || (!offer.titleEn && !offer.titleMl)) return null;
        const badge = pickLocalized(offer.badgeEn, offer.badgeMl, lang);
        const title = pickLocalized(offer.titleEn, offer.titleMl, lang);
        const subtitle = pickLocalized(offer.subtitleEn, offer.subtitleMl, lang);
        const offerWa = buildWhatsappUrl(
          business.whatsapp || business.phone,
          offer.whatsappText || `Hi ${bizName}, I'd like to claim offer: ${title}${offer.code ? ` (Code: ${offer.code})` : ""}`
        );
        return (
          <section
            key={key}
            className="relative overflow-hidden rounded-2xl p-4 text-white shadow-soft"
            style={{
              background: `linear-gradient(135deg, ${accent.hex} 0%, #92400e 100%)`,
            }}
          >
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/10" />
            <div className="flex items-start justify-between gap-2">
              <div>
                {badge && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide backdrop-blur-sm">
                    <Sparkles className="h-3 w-3" />
                    {badge}
                  </span>
                )}
                <h2 className="mt-2 text-lg font-bold leading-snug">{title}</h2>
                {subtitle && <p className="mt-1 text-xs text-white/90">{subtitle}</p>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {offer.code && (
                <button
                  type="button"
                  onClick={() => handleCopy(offer.code, "offer")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/15 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm transition hover:bg-white/25"
                >
                  <span>
                    {copy.offerCode}: <strong className="tracking-wider">{offer.code}</strong>
                  </span>
                  {copiedKey === "offer" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              {offer.validUntil && (
                <span className="text-[11px] text-white/80">
                  {copy.validUntil} {offer.validUntil}
                </span>
              )}
            </div>
            <a
              href={offerWa}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_tap")}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-50"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              {copy.claimOffer}
            </a>
          </section>
        );
      }

      case "review_booster": {
        if (!retailCfg.highlightReviewBooster || !business.googleReviewUrl) return null;
        const note = pickLocalized(
          retailCfg.reviewIncentiveNoteEn,
          retailCfg.reviewIncentiveNoteMl,
          lang
        );
        return (
          <section
            key={key}
            className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 shadow-card"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-wider text-amber-700">
                {copy.reviewBoosterEyebrow}
              </span>
              <div className="flex gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
            </div>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">
              {copy.googleReviewTitle}
            </h2>
            {note && <p className="mt-1 text-xs leading-relaxed text-slate-600">{note}</p>}
            <a
              href={safeHref(business.googleReviewUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("review_tap")}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
            >
              <Star className="h-4 w-4 fill-white" />
              {copy.googleReviewCta}
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          </section>
        );
      }

      case "social_links": {
        const store = retailCfg.onlineStore;
        const showStore = business.templateId === "retail_cafe_salon" && Boolean(store?.enabled);
        const hasAnySocial = Boolean(
          business.instagramUrl || business.catalogUrl || store?.facebookUrl || store?.youtubeUrl
        );
        if (!showStore && !hasAnySocial) return null;

        const storeHeadline = store
          ? pickLocalized(store.headlineEn, store.headlineMl, lang)
          : "";
        const storeNote = store
          ? pickLocalized(store.deliveryNoteEn, store.deliveryNoteMl, lang)
          : "";

        return (
          <section key={key} className="space-y-2.5">
            {showStore && (
              <div
                className="rounded-2xl border p-4 shadow-card"
                style={{ backgroundColor: accent.soft, borderColor: accent.ring }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm"
                      style={{ color: accent.hex }}
                    >
                      <ShoppingBag className="h-3 w-3" />
                      {lang === "ml" ? "ഓൺലൈൻ / സോഷ്യൽ സ്റ്റോർ" : "Online / Social Store"}
                    </span>
                    <h2 className="mt-2 text-base font-extrabold text-slate-900">
                      {storeHeadline || (lang === "ml" ? "വാട്സ്ആപ്പിൽ ഓർഡർ അഭ്യർത്ഥിക്കൂ" : "Send Order Request on WhatsApp")}
                    </h2>
                    {storeNote && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-700">{storeNote}</p>
                    )}
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {store?.acceptUpi && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm">
                      UPI Accepted
                    </span>
                  )}
                  {store?.acceptCod && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm">
                      COD Available
                    </span>
                  )}
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-medium text-slate-600 shadow-sm">
                    {lang === "ml" ? "വെണ്ടർ നേരിട്ട് സ്ഥിരീകരിക്കും" : "Confirmed directly by vendor"}
                  </span>
                </div>
                {(store?.facebookUrl || store?.youtubeUrl) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {store.facebookUrl && (
                      <a
                        href={safeHref(store.facebookUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 shadow-sm hover:bg-blue-50"
                      >
                        Facebook
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {store.youtubeUrl && (
                      <a
                        href={safeHref(store.youtubeUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 shadow-sm hover:bg-rose-50"
                      >
                        YouTube
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            {(retailCfg.showInstagramCard && business.instagramUrl) || business.catalogUrl ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {retailCfg.showInstagramCard && business.instagramUrl && (
                  <a
                    href={safeHref(business.instagramUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track("instagram_tap")}
                    className="flex items-center gap-3 rounded-2xl border border-pink-200/80 bg-gradient-to-r from-pink-50 to-orange-50 p-3.5 shadow-card transition hover:shadow-soft"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white">
                      <Instagram className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {copy.instagramLabel}
                      </p>
                      <p className="truncate text-xs text-slate-600">{copy.instagramSub}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
                  </a>
                )}
                {business.catalogUrl && (
                  <a
                    href={safeHref(business.catalogUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track("catalog_tap")}
                    className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-card transition hover:shadow-soft"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: accent.hex }}
                    >
                      <ShoppingBag className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {copy.catalogLabel}
                      </p>
                      <p className="truncate text-xs text-slate-600">{copy.catalogSub}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
                  </a>
                )}
              </div>
            ) : null}
          </section>
        );
      }

      case "doctor_bar": {
        if (!clinicCfg.doctorName && !clinicCfg.specializationEn && !clinicCfg.specializationMl) {
          return null;
        }
        const spec = pickLocalized(clinicCfg.specializationEn, clinicCfg.specializationMl, lang);
        return (
          <section
            key={key}
            className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
          >
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: accent.soft, color: accent.hex }}
            >
              <Stethoscope className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {copy.doctorConsultation}
              </p>
              <p className="truncate text-base font-bold text-slate-900">
                {clinicCfg.doctorName || bizName}
              </p>
              <p className="text-xs text-slate-600">
                {spec}
                {clinicCfg.registrationNote ? ` · ${clinicCfg.registrationNote}` : ""}
              </p>
            </div>
          </section>
        );
      }

      case "appointment_cta": {
        return (
          <section
            key={key}
            className="rounded-2xl border p-4 shadow-card"
            style={{ backgroundColor: accent.soft, borderColor: accent.ring }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" style={{ color: accent.hex }} />
                <h2 className="text-sm font-bold text-slate-900">{copy.requestAppointment}</h2>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-sm">
                {openStatus.label}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(clinicCfg.slotOptions || []).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(slot);
                    scrollToEnquiry();
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-1.5 text-xs font-medium transition",
                    selectedSlot === slot
                      ? "border-transparent text-white shadow-sm"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  )}
                  style={selectedSlot === slot ? { backgroundColor: accent.hex } : undefined}
                >
                  {slot}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => scrollToEnquiry()}
              className="mt-3 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: accent.hex }}
            >
              {pickLocalized(tplDef.primaryCtaEn, tplDef.primaryCtaMl, lang)}
            </button>
          </section>
        );
      }

      case "quote_cta": {
        const prompt = pickLocalized(msmeCfg.quotePromptEn, msmeCfg.quotePromptMl, lang);
        const areas = pickLocalized(msmeCfg.serviceAreasEn, msmeCfg.serviceAreasMl, lang);
        const quoteWa = buildWhatsappUrl(
          business.whatsapp || business.phone,
          [
            `Hi ${bizName}, I'd like an instant quote.`,
            quoteService ? `Service: ${quoteService}` : "",
            quoteArea ? `Location/Area: ${quoteArea}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        );
        return (
          <section
            key={key}
            className="rounded-2xl border p-4 shadow-soft"
            style={{ backgroundColor: accent.soft, borderColor: accent.ring }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">{copy.instantQuoteTitle}</h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  {prompt || copy.instantQuoteSubtitle}
                </p>
              </div>
              {msmeCfg.yearsExperience && (
                <span className="shrink-0 rounded-xl bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm">
                  {msmeCfg.yearsExperience}
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={quoteService}
                onChange={(e) => setQuoteService(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
              >
                <option value="">{copy.selectService}</option>
                {activeServices.map((s) => {
                  const sName = pickLocalized(s.nameEn, s.nameMl, lang);
                  return (
                    <option key={s.id} value={sName}>
                      {sName}
                    </option>
                  );
                })}
              </select>
              <input
                type="text"
                value={quoteArea}
                onChange={(e) => setQuoteArea(e.target.value)}
                placeholder={copy.locationArea}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-400"
              />
            </div>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <a
                href={quoteWa}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("whatsapp_tap")}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <MessageCircle className="h-4 w-4" />
                {copy.getQuote}
              </a>
              <button
                type="button"
                onClick={() => scrollToEnquiry()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                {copy.enquire}
              </button>
            </div>
            {areas && (
              <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-600">
                <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: accent.hex }} />
                <span>
                  <strong>{copy.serviceAreas}:</strong> {areas}
                </span>
              </p>
            )}
          </section>
        );
      }

      case "portfolio": {
        if (gallery.length === 0) return null;
        return (
          <section key={key} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{copy.portfolio}</h2>
              <span className="text-xs text-slate-500">{gallery.length} photos</span>
            </div>
            <div
              className={cn(
                "grid gap-2.5",
                gallery.length === 1 ? "grid-cols-1" : "grid-cols-2"
              )}
            >
              {gallery.map((photo) => {
                const caption = pickLocalized(photo.captionEn, photo.captionMl, lang);
                return (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-left shadow-card transition hover:shadow-soft"
                  >
                    <img
                      src={safeImageSrc(photo.imageUrl)}
                      alt={caption || bizName}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {photo.tag && (
                      <span className="absolute left-2 top-2 rounded-full bg-slate-900/70 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                        {photo.tag}
                      </span>
                    )}
                    {caption && (
                      <div className="bg-white px-2.5 py-2">
                        <p className="line-clamp-1 text-xs font-medium text-slate-800">
                          {caption}
                        </p>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );
      }

      case "services": {
        if (activeServices.length === 0) return null;
        const heading =
          business.templateId === "retail_cafe_salon" ? copy.menuCatalog : copy.services;
        return (
          <section key={key} className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">{heading}</h2>
              <span className="text-xs text-slate-500">{activeServices.length} items</span>
            </div>
            <div className="space-y-2.5">
              {activeServices.map((item) => {
                const name = pickLocalized(item.nameEn, item.nameMl, lang);
                const desc = pickLocalized(item.descriptionEn, item.descriptionMl, lang);
                const itemWa = buildWhatsappUrl(
                  business.whatsapp || business.phone,
                  `Hi ${bizName}, I'd like to enquire about: ${name}`
                );
                return (
                  <div
                    key={item.id}
                    className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-card"
                  >
                    {item.imageUrl && (
                      <img
                        src={safeImageSrc(item.imageUrl)}
                        alt={name}
                        loading="lazy"
                        className="h-20 w-20 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold leading-snug text-slate-900">
                            {name}
                          </h3>
                          <span
                            className="shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold"
                            style={{ backgroundColor: accent.soft, color: accent.hex }}
                          >
                            {item.askForQuote || item.priceInr === null
                              ? copy.askForQuote
                              : formatInr(item.priceInr)}
                          </span>
                        </div>
                        {desc && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-600">{desc}</p>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <a
                          href={itemWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => track("whatsapp_tap")}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3 w-3" />
                          {business.templateId === "retail_cafe_salon" &&
                          retailCfg.onlineStore?.enabled &&
                          !item.askForQuote
                            ? lang === "ml"
                              ? "ഓർഡർ അഭ്യർത്ഥന"
                              : "Order Request"
                            : item.askForQuote
                            ? copy.getQuote
                            : copy.whatsapp}
                        </a>
                        <button
                          type="button"
                          onClick={() => scrollToEnquiry(item.id)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                          {copy.enquire}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case "about": {
        if (!about && !address) return null;
        return (
          <section
            key={key}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
          >
            <h2 className="text-base font-bold text-slate-900">{copy.about}</h2>
            {about && (
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{about}</p>
            )}
            {address && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent.hex }} />
                <div className="flex-1">
                  <p>{address}</p>
                  {business.mapsUrl && (
                    <a
                      href={safeHref(business.mapsUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => track("map_tap")}
                      className="mt-1 inline-flex items-center gap-1 font-semibold hover:underline"
                      style={{ color: accent.hex }}
                    >
                      {copy.directions}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>
        );
      }

      case "hours": {
        return (
          <section
            key={key}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" style={{ color: accent.hex }} />
                <h2 className="text-base font-bold text-slate-900">{copy.hours}</h2>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                  openStatus.isOpen
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                )}
              >
                {openStatus.isOpen ? copy.openNow : copy.closedNow}
              </span>
            </div>
            <div className="mt-3 divide-y divide-slate-100">
              {DAY_ORDER.map((day) => {
                const d = business.hours[day];
                return (
                  <div
                    key={day}
                    className="flex items-center justify-between py-1.5 text-xs"
                  >
                    <span className="font-medium text-slate-700">{copy.days[day]}</span>
                    <span className={d.closed ? "text-rose-500 font-medium" : "text-slate-600"}>
                      {d.closed
                        ? copy.closed
                        : `${formatTime12h(d.open)} – ${formatTime12h(d.close)}`}
                    </span>
                  </div>
                );
              })}
            </div>
            {hoursNote && (
              <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                {hoursNote}
              </p>
            )}
          </section>
        );
      }

      case "upi": {
        if (!business.upiId && !business.upiQrUrl) return null;
        const qrSrc = business.upiQrUrl
          ? safeImageSrc(business.upiQrUrl)
          : `/api/qr?format=svg&data=${encodeURIComponent(upiUri)}&color=${encodeURIComponent(accent.hex)}`;
        return (
          <section
            key={key}
            className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-card"
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-700">
              <QrCode className="h-3.5 w-3.5" style={{ color: accent.hex }} />
              {copy.payViaUpi}
            </div>
            <div className="mx-auto mt-3 flex w-44 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
              <img
                src={qrSrc}
                alt={`UPI QR for ${bizName}`}
                className="h-36 w-36 object-contain"
                onLoad={() => track("upi_view")}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">{copy.scanToPay}</p>
            {business.upiId && (
              <div className="mt-2.5 flex items-center justify-center gap-2">
                <code className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                  {business.upiId}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(business.upiId, "upi")}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {copiedKey === "upi" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      {copy.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {copy.copyUpi}
                    </>
                  )}
                </button>
              </div>
            )}
          </section>
        );
      }

      case "enquiry": {
        const isClinic = business.templateId === "clinic";
        return (
          <section
            key={key}
            id={previewMode ? "preview-enquiry" : "enquiry-section"}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
          >
            <h2 className="text-base font-bold text-slate-900">
              {isClinic ? copy.requestAppointment : copy.enquire}
            </h2>
            {isClinic && clinicCfg.emergencyDisclaimer && (
              <div className="mt-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{copy.medicalDisclaimer}</span>
              </div>
            )}

            {submittedWaUrl ? (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <Check className="h-5 w-5" />
                </div>
                <p className="mt-2 text-sm font-bold text-emerald-950">
                  {copy.enquirySavedTitle}
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  {copy.enquirySavedSubtitle}
                </p>
                <div className="mt-3 flex flex-col gap-2">
                  <a
                    href={submittedWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {copy.alsoSendWhatsapp}
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedWaUrl("");
                      setCustName("");
                      setCustPhone("");
                      setMessage("");
                    }}
                    className="text-xs font-semibold text-emerald-800 hover:underline"
                  >
                    {copy.sendAnother}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitEnquiry} className="mt-3 space-y-2.5">
                <input
                  type="text"
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder={copy.yourName}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
                <input
                  type="tel"
                  required
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder={copy.phoneNumber}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
                {activeServices.length > 0 && (
                  <select
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-slate-400 focus:bg-white"
                  >
                    <option value="">{copy.selectService}</option>
                    {activeServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {pickLocalized(s.nameEn, s.nameMl, lang)}
                      </option>
                    ))}
                  </select>
                )}
                {isClinic && clinicCfg.slotOptions.length > 0 && (
                  <select
                    value={selectedSlot}
                    onChange={(e) => setSelectedSlot(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-slate-400 focus:bg-white"
                  >
                    {clinicCfg.slotOptions.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                )}
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={copy.message}
                  className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                />
                {submitError && (
                  <p className="text-xs font-medium text-rose-600">{submitError}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                  style={{ backgroundColor: accent.hex }}
                >
                  <Send className="h-4 w-4" />
                  {submitting
                    ? copy.sending
                    : isClinic
                    ? copy.requestAppointment
                    : copy.sendEnquiry}
                </button>
              </form>
            )}
          </section>
        );
      }

      case "review_footer": {
        if (!business.googleReviewUrl) return null;
        return (
          <section
            key={key}
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4"
          >
            <div>
              <div className="flex items-center gap-0.5 text-amber-400">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className="h-3.5 w-3.5 fill-amber-400" />
                ))}
              </div>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {copy.googleReviewTitle}
              </p>
            </div>
            <a
              href={safeHref(business.googleReviewUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("review_tap")}
              className="shrink-0 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-600"
            >
              {copy.googleReviewCta}
            </a>
          </section>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      className={cn(
        "relative mx-auto w-full bg-slate-50 text-slate-900",
        previewMode ? "min-h-full" : "min-h-screen max-w-md shadow-xl sm:border-x sm:border-slate-200",
        lang === "ml" && "lang-ml"
      )}
    >
      {/* Hero Cover */}
      <div className="relative h-44 w-full overflow-hidden bg-slate-200">
        {business.coverUrl ? (
          <img
            src={safeImageSrc(business.coverUrl)}
            alt={bizName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="h-full w-full"
            style={{
              background: `linear-gradient(135deg, ${accent.hex} 0%, #0f172a 100%)`,
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/55 via-slate-900/10 to-transparent" />

        {/* Language & QR Share Controls */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {!previewMode && baseUrl && (
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-sm backdrop-blur-sm transition hover:bg-white"
              aria-label="Show dynamic QR code"
            >
              <QrCode className="h-3.5 w-3.5" style={{ color: accent.hex }} />
            </button>
          )}
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "en" ? "ml" : "en"))}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm backdrop-blur-sm transition hover:bg-white"
          >
            <Globe className="h-3.5 w-3.5" style={{ color: accent.hex }} />
            {copy.langSwitch}
          </button>
        </div>
      </div>

      {/* Business Identity Card */}
      <div className="relative -mt-10 px-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft">
          <div className="flex items-start gap-3.5">
            {business.logoUrl ? (
              <img
                src={safeImageSrc(business.logoUrl)}
                alt={bizName}
                className="h-16 w-16 shrink-0 rounded-2xl border-2 border-white object-cover shadow-md"
              />
            ) : (
              <div
                className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold text-white shadow-md"
                style={{ backgroundColor: accent.hex }}
              >
                {(bizName || "B").slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {business.category && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                    style={{ backgroundColor: accent.soft, color: accent.hex }}
                  >
                    {business.category}
                  </span>
                )}
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                    openStatus.isOpen
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      openStatus.isOpen ? "bg-emerald-500" : "bg-slate-400"
                    )}
                  />
                  {openStatus.isOpen ? copy.openNow : copy.closedNow}
                </span>
              </div>
              <h1 className="mt-1 text-lg font-extrabold leading-tight text-slate-900">
                {bizName}
              </h1>
              {tagline && (
                <p className="mt-0.5 text-xs leading-snug text-slate-600">{tagline}</p>
              )}
            </div>
          </div>

          {/* Inline quick action pills */}
          <div className="mt-3.5 grid grid-cols-4 gap-2">
            <a
              href={`tel:${cleanPhone(business.phone)}`}
              onClick={() => track("call_tap")}
              className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 py-2 text-[11px] font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              <Phone className="h-4 w-4" style={{ color: accent.hex }} />
              {copy.call}
            </a>
            <a
              href={waBase}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_tap")}
              className="flex flex-col items-center gap-1 rounded-xl bg-emerald-50 py-2 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              {copy.whatsapp}
            </a>
            <a
              href={business.mapsUrl ? safeHref(business.mapsUrl) : "#enquiry-section"}
              target={business.mapsUrl ? "_blank" : undefined}
              rel={business.mapsUrl ? "noopener noreferrer" : undefined}
              onClick={() => track("map_tap")}
              className="flex flex-col items-center gap-1 rounded-xl bg-slate-50 py-2 text-[11px] font-semibold text-slate-800 transition hover:bg-slate-100"
            >
              <MapPin className="h-4 w-4" style={{ color: accent.hex }} />
              {copy.directions}
            </a>
            <button
              type="button"
              onClick={() => scrollToEnquiry()}
              className="flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: accent.hex }}
            >
              <Send className="h-4 w-4" />
              {copy.enquire}
            </button>
          </div>
        </div>
      </div>

      {/* Template-Driven Sections */}
      <main className="space-y-4 px-4 py-4 pb-28">
        {tplDef.sectionOrder.map((sec) => renderSection(sec))}

        <footer className="pt-2 text-center text-[11px] text-slate-500">
          <p>
            {copy.poweredBy}{" "}
            <Link href="/" className="font-bold text-slate-700 hover:underline">
              {SITE_CONFIG.name}
            </Link>
          </p>
          <div className="mt-1 flex items-center justify-center gap-3">
            <Link href="/privacy" className="hover:underline">
              {copy.privacy}
            </Link>
            <span>·</span>
            <Link href="/terms" className="hover:underline">
              {copy.terms}
            </Link>
          </div>
        </footer>
      </main>

      {/* Sticky Bottom Action Bar */}
      {!previewMode && (
        <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-slate-200/90 bg-white/95 px-3 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <a
              href={`tel:${cleanPhone(business.phone)}`}
              onClick={() => track("call_tap")}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 transition hover:bg-slate-100"
              aria-label={copy.call}
            >
              <Phone className="h-5 w-5" />
            </a>
            <a
              href={waBase}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_tap")}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              {copy.whatsapp}
            </a>
            <button
              type="button"
              onClick={() => scrollToEnquiry()}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: accent.hex }}
            >
              {pickLocalized(tplDef.primaryCtaEn, tplDef.primaryCtaMl, lang)}
            </button>
          </div>
        </div>
      )}

      {/* Portfolio Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <img
              src={safeImageSrc(lightboxPhoto.imageUrl)}
              alt={pickLocalized(lightboxPhoto.captionEn, lightboxPhoto.captionMl, lang)}
              className="max-h-[75vh] w-full rounded-2xl object-contain"
            />
            {(lightboxPhoto.captionEn || lightboxPhoto.captionMl) && (
              <p className="mt-3 text-center text-sm font-medium text-white">
                {pickLocalized(lightboxPhoto.captionEn, lightboxPhoto.captionMl, lang)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Dynamic QR Share Modal */}
      {showQrModal && baseUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-white p-5 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="text-left">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Dynamic QR Code
                </p>
                <p className="text-sm font-extrabold text-slate-900">{bizName}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-auto mt-3 flex w-48 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2.5">
              <img
                src={`/api/qr?format=svg&data=${encodeURIComponent(`${baseUrl}/q/${business.shortCode}`)}`}
                alt={`Dynamic QR for ${bizName}`}
                className="h-40 w-40"
              />
            </div>
            <p className="mt-2 truncate font-mono text-[11px] text-slate-500">
              {baseUrl.replace(/^https?:\/\//, "")}/q/{business.shortCode}
            </p>
            <button
              type="button"
              onClick={() => handleCopy(`${baseUrl}/q/${business.shortCode}`, "qr-share")}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              {copiedKey === "qr-share" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === "qr-share" ? copy.copied : "Copy QR Link"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
