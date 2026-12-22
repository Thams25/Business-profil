"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  PencilLine,
  Plus,
  Save,
  Sparkles,
  Stethoscope,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import { ProfileRenderer } from "@/components/ProfileRenderer";
import { ACCENT_PRESETS, SITE_CONFIG } from "@/config/site";
import { TEMPLATE_LIST } from "@/config/templates";
import { DAY_ORDER, UI_STRINGS } from "@/i18n/dictionaries";
import { uploadCompressedImage } from "@/lib/image";
import { cn, slugifyName } from "@/lib/utils";
import type {
  BusinessProfile,
  GalleryPhoto,
  ServiceItem,
  TemplateId,
} from "@/types/profile";

interface BuilderClientProps {
  initialBusiness: BusinessProfile;
  initialServices: ServiceItem[];
  initialGallery: GalleryPhoto[];
}

type BuilderTab = "identity" | "contact" | "extras" | "services" | "portfolio" | "publish";

const TEMPLATE_ICONS = {
  clinic: Stethoscope,
  service_msme: Wrench,
  retail_cafe_salon: Sparkles,
};

export function BuilderClient({
  initialBusiness,
  initialServices,
  initialGallery,
}: BuilderClientProps) {
  const [business, setBusiness] = useState<BusinessProfile>(initialBusiness);
  const [services, setServices] = useState<ServiceItem[]>(initialServices);
  const [gallery, setGallery] = useState<GalleryPhoto[]>(initialGallery);

  const [mobilePane, setMobilePane] = useState<"edit" | "preview">("edit");
  const [tab, setTab] = useState<BuilderTab>("identity");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [slugState, setSlugState] = useState<{ available: boolean; error: string }>({
    available: true,
    error: "",
  });

  // Sync if user switches active business via sidebar dropdown
  useEffect(() => {
    setBusiness(initialBusiness);
    setServices(initialServices);
    setGallery(initialGallery);
  }, [initialBusiness, initialServices, initialGallery]);

  useEffect(() => {
    if (business.slug === initialBusiness.slug) {
      setSlugState({ available: true, error: "" });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/slug-check?slug=${encodeURIComponent(business.slug)}&excludeId=${encodeURIComponent(business.id)}`
        );
        const data = await res.json();
        setSlugState({ available: data.available, error: data.error || "" });
      } catch {
        setSlugState({ available: true, error: "" });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [business.slug, business.id, initialBusiness.slug]);

  const updateBiz = <K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) => {
    setBusiness((prev) => ({ ...prev, [key]: value }));
  };

  const showToast = (type: "ok" | "err", text: string) => {
    setStatusMsg({ type, text });
    setTimeout(() => setStatusMsg(null), 3200);
  };

  const handleSaveAll = async () => {
    if (!slugState.available) {
      showToast("err", slugState.error || "Please pick an available link name.");
      return;
    }
    setSaving(true);
    try {
      const bizRes = await fetch(`/api/businesses/${business.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: business.slug,
          templateId: business.templateId,
          defaultLang: business.defaultLang,
          nameEn: business.nameEn,
          nameMl: business.nameMl,
          taglineEn: business.taglineEn,
          taglineMl: business.taglineMl,
          aboutEn: business.aboutEn,
          aboutMl: business.aboutMl,
          category: business.category,
          phone: business.phone,
          whatsapp: business.whatsapp,
          email: business.email,
          instagramUrl: business.instagramUrl,
          catalogUrl: business.catalogUrl,
          addressEn: business.addressEn,
          addressMl: business.addressMl,
          mapsUrl: business.mapsUrl,
          googleReviewUrl: business.googleReviewUrl,
          logoUrl: business.logoUrl,
          coverUrl: business.coverUrl,
          upiId: business.upiId,
          upiQrUrl: business.upiQrUrl,
          hours: business.hours,
          hoursNoteEn: business.hoursNoteEn,
          hoursNoteMl: business.hoursNoteMl,
          templateConfig: business.templateConfig,
          themeColor: business.themeColor,
          isPublished: business.isPublished,
        }),
      });
      const bizData = await bizRes.json();
      if (!bizRes.ok) throw new Error(bizData.error || "Failed to save profile");

      const srvRes = await fetch(`/api/businesses/${business.id}/services`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          services: services.map((s, idx) => ({ ...s, sortOrder: idx })),
        }),
      });
      const srvData = await srvRes.json();
      if (!srvRes.ok) throw new Error(srvData.error || "Failed to save services");

      const galRes = await fetch(`/api/businesses/${business.id}/gallery`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gallery: gallery.map((g, idx) => ({ ...g, sortOrder: idx })),
        }),
      });
      const galData = await galRes.json();
      if (!galRes.ok) throw new Error(galData.error || "Failed to save portfolio");

      setServices(srvData.services || services);
      setGallery(galData.gallery || gallery);
      showToast("ok", "Saved! Live page & QR updated.");
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (
    file: File | undefined,
    fieldKey: string,
    onDone: (url: string) => void,
    maxWidth = 900
  ) => {
    if (!file) return;
    setUploading(fieldKey);
    try {
      const url = await uploadCompressedImage(file, maxWidth);
      onDone(url);
      showToast("ok", "Image compressed to WebP & uploaded.");
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading("");
    }
  };

  const switchTemplate = (nextTpl: TemplateId) => {
    const preset = TEMPLATE_LIST.find((t) => t.id === nextTpl);
    setBusiness((prev) => ({
      ...prev,
      templateId: nextTpl,
      themeColor: preset ? preset.defaultAccent : prev.themeColor,
    }));
  };

  const tabs: Array<{ id: BuilderTab; label: string }> = [
    { id: "identity", label: "Template & Info" },
    { id: "extras", label: "Template Extras" },
    { id: "services", label: `Services (${services.length})` },
    { id: "portfolio", label: `Portfolio (${gallery.length})` },
    { id: "contact", label: "Contact & Hours" },
    { id: "publish", label: "UPI & Link" },
  ];

  const moveItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const copy = [...arr];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    return copy;
  };

  const offer = business.templateConfig.retail_cafe_salon.offerBanner;
  const clinicCfg = business.templateConfig.clinic;
  const msmeCfg = business.templateConfig.service_msme;
  const retailCfg = business.templateConfig.retail_cafe_salon;

  return (
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-5">
      {/* Top Action Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 sm:text-xl">
            Profile Builder
          </h1>
          <p className="text-xs text-slate-500">
            Changes preview live — hit Save to publish.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/${business.slug}`}
            target="_blank"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:inline-flex"
          >
            Live Page
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60 sm:text-sm"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div
          className={cn(
            "mb-3 flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold",
            statusMsg.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          )}
        >
          {statusMsg.type === "ok" && <Check className="h-4 w-4" />}
          {statusMsg.text}
        </div>
      )}

      {/* Mobile Edit / Preview Switcher */}
      <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("edit")}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition",
            mobilePane === "edit" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          )}
        >
          <PencilLine className="h-3.5 w-3.5" />
          Edit
        </button>
        <button
          type="button"
          onClick={() => setMobilePane("preview")}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition",
            mobilePane === "preview" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
          )}
        >
          <Eye className="h-3.5 w-3.5" />
          Live Preview
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        {/* LEFT: Form Editor */}
        <div
          className={cn(
            "rounded-3xl border border-slate-200 bg-white shadow-card",
            mobilePane === "preview" && "hidden lg:block"
          )}
        >
          {/* Tabs */}
          <div className="no-scrollbar flex overflow-x-auto border-b border-slate-200 px-2 pt-2">
            {tabs.map((tItem) => (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setTab(tItem.id)}
                className={cn(
                  "shrink-0 border-b-2 px-3.5 py-2.5 text-xs font-bold transition",
                  tab === tItem.id
                    ? "border-emerald-700 text-emerald-800"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                )}
              >
                {tItem.label}
              </button>
            ))}
          </div>

          <div className="space-y-5 p-4 sm:p-6">
            {/* TAB: TEMPLATE & IDENTITY */}
            {tab === "identity" && (
              <>
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-700">
                    Active Template (switch anytime — data stays safe)
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {TEMPLATE_LIST.map((tpl) => {
                      const Icon = TEMPLATE_ICONS[tpl.id];
                      const active = business.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => switchTemplate(tpl.id)}
                          className={cn(
                            "flex items-center gap-2.5 rounded-2xl border-2 p-3 text-left transition",
                            active
                              ? "border-emerald-600 bg-emerald-50/50"
                              : "border-slate-200 hover:border-slate-300"
                          )}
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: tpl.defaultAccent }}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold text-slate-900">
                              {tpl.nameEn}
                            </p>
                            <p className="truncate text-[10px] text-slate-500">
                              {tpl.badgeEn}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Accent Colors */}
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-700">
                    Theme Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updateBiz("themeColor", preset.hex)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition",
                          business.themeColor.toLowerCase() === preset.hex.toLowerCase()
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        )}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-white/40"
                          style={{ backgroundColor: preset.hex }}
                        />
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Logo & Cover Upload */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-bold text-slate-700">Logo (square)</p>
                    <div className="mt-2 flex items-center gap-3">
                      {business.logoUrl ? (
                        <img
                          src={business.logoUrl}
                          alt="Logo"
                          className="h-12 w-12 rounded-xl object-cover border border-slate-200 bg-white"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-200 text-slate-500">
                          <ImageIcon className="h-5 w-5" />
                        </div>
                      )}
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading === "logo" ? "Uploading…" : "Upload WebP"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(e.target.files?.[0], "logo", (u) => updateBiz("logoUrl", u), 360)
                          }
                        />
                      </label>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-bold text-slate-700">Cover Banner</p>
                    <div className="mt-2 flex items-center gap-3">
                      {business.coverUrl ? (
                        <img
                          src={business.coverUrl}
                          alt="Cover"
                          className="h-12 w-20 rounded-xl object-cover border border-slate-200 bg-white"
                        />
                      ) : (
                        <div className="flex h-12 w-20 items-center justify-center rounded-xl bg-slate-200 text-slate-500">
                          <ImageIcon className="h-5 w-5" />
                        </div>
                      )}
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50">
                        <Upload className="h-3.5 w-3.5" />
                        {uploading === "cover" ? "Uploading…" : "Upload Cover"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(e.target.files?.[0], "cover", (u) => updateBiz("coverUrl", u), 1000)
                          }
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Bilingual Name / Tagline / About */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Business Name (EN)
                    </label>
                    <input
                      type="text"
                      value={business.nameEn}
                      onChange={(e) => updateBiz("nameEn", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      പേര് (Malayalam)
                    </label>
                    <input
                      type="text"
                      value={business.nameMl}
                      onChange={(e) => updateBiz("nameMl", e.target.value)}
                      className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Category Badge
                    </label>
                    <input
                      type="text"
                      value={business.category}
                      onChange={(e) => updateBiz("category", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Default Language
                    </label>
                    <select
                      value={business.defaultLang}
                      onChange={(e) => updateBiz("defaultLang", e.target.value as "en" | "ml")}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    >
                      <option value="en">English (toggle to Malayalam)</option>
                      <option value="ml">Malayalam (toggle to English)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Short Tagline (EN)
                    </label>
                    <input
                      type="text"
                      value={business.taglineEn}
                      onChange={(e) => updateBiz("taglineEn", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      ടാഗ്‌ലൈൻ (Malayalam)
                    </label>
                    <input
                      type="text"
                      value={business.taglineMl}
                      onChange={(e) => updateBiz("taglineMl", e.target.value)}
                      className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      About (EN)
                    </label>
                    <textarea
                      rows={3}
                      value={business.aboutEn}
                      onChange={(e) => updateBiz("aboutEn", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      ഞങ്ങളെക്കുറിച്ച് (Malayalam)
                    </label>
                    <textarea
                      rows={3}
                      value={business.aboutMl}
                      onChange={(e) => updateBiz("aboutMl", e.target.value)}
                      className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            {/* TAB: TEMPLATE EXTRAS */}
            {tab === "extras" && (
              <div className="space-y-4">
                {business.templateId === "clinic" && (
                  <>
                    <div className="rounded-2xl bg-teal-50 p-3.5 text-xs text-teal-900">
                      <strong>Template 1 · Clinics &amp; Healthcare</strong> — Configure doctor
                      details and appointment slot chips shown on your page.
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Doctor Name
                        </label>
                        <input
                          type="text"
                          value={clinicCfg.doctorName || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              clinic: { ...clinicCfg, doctorName: e.target.value },
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Registration Note (optional)
                        </label>
                        <input
                          type="text"
                          value={clinicCfg.registrationNote || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              clinic: { ...clinicCfg, registrationNote: e.target.value },
                            })
                          }
                          placeholder="e.g., KDC Reg #14892"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Specialization (EN)
                        </label>
                        <input
                          type="text"
                          value={clinicCfg.specializationEn || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              clinic: { ...clinicCfg, specializationEn: e.target.value },
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          വിഭാഗം (Malayalam)
                        </label>
                        <input
                          type="text"
                          value={clinicCfg.specializationMl || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              clinic: { ...clinicCfg, specializationMl: e.target.value },
                            })
                          }
                          className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Appointment Slot Options (comma separated)
                      </label>
                      <input
                        type="text"
                        value={(clinicCfg.slotOptions || []).join(", ")}
                        onChange={(e) =>
                          updateBiz("templateConfig", {
                            ...business.templateConfig,
                            clinic: {
                              ...clinicCfg,
                              slotOptions: e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={clinicCfg.emergencyDisclaimer}
                        onChange={(e) =>
                          updateBiz("templateConfig", {
                            ...business.templateConfig,
                            clinic: { ...clinicCfg, emergencyDisclaimer: e.target.checked },
                          })
                        }
                      />
                      Show medical record &amp; emergency disclaimer on enquiry form (recommended)
                    </label>
                  </>
                )}

                {business.templateId === "service_msme" && (
                  <>
                    <div className="rounded-2xl bg-indigo-50 p-3.5 text-xs text-indigo-900">
                      <strong>Template 2 · Local Service &amp; Trade MSMEs</strong> — Highlight
                      your Photo Portfolio, service coverage &amp; Instant WhatsApp Quote prompt.
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Service Areas (EN)
                        </label>
                        <input
                          type="text"
                          value={msmeCfg.serviceAreasEn || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              service_msme: { ...msmeCfg, serviceAreasEn: e.target.value },
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Years of Experience Badge
                        </label>
                        <input
                          type="text"
                          value={msmeCfg.yearsExperience || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              service_msme: { ...msmeCfg, yearsExperience: e.target.value },
                            })
                          }
                          placeholder="e.g., 12+ yrs"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Quote Prompt (EN)
                        </label>
                        <textarea
                          rows={2}
                          value={msmeCfg.quotePromptEn || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              service_msme: { ...msmeCfg, quotePromptEn: e.target.value },
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          ക്വോട്ട് സന്ദേശം (Malayalam)
                        </label>
                        <textarea
                          rows={2}
                          value={msmeCfg.quotePromptMl || ""}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              service_msme: { ...msmeCfg, quotePromptMl: e.target.value },
                            })
                          }
                          className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  </>
                )}

                {business.templateId === "retail_cafe_salon" && (
                  <>
                    <div className="rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-900">
                      <strong>Template 3 · Retail, Cafes &amp; Salons</strong> — Control your
                      Festival Offer Banner, 1-Tap Google Review Booster, and Instagram card.
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800">
                      <input
                        type="checkbox"
                        checked={offer.enabled}
                        onChange={(e) =>
                          updateBiz("templateConfig", {
                            ...business.templateConfig,
                            retail_cafe_salon: {
                              ...retailCfg,
                              offerBanner: { ...offer, enabled: e.target.checked },
                            },
                          })
                        }
                      />
                      Show Festival Offer Banner at top of page
                    </label>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Badge Text (EN)
                        </label>
                        <input
                          type="text"
                          value={offer.badgeEn}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                offerBanner: { ...offer, badgeEn: e.target.value },
                              },
                            })
                          }
                          placeholder="ONAM SPECIAL"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Coupon Code
                        </label>
                        <input
                          type="text"
                          value={offer.code}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                offerBanner: { ...offer, code: e.target.value },
                              },
                            })
                          }
                          placeholder="ONAM20"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Offer Headline (EN)
                        </label>
                        <input
                          type="text"
                          value={offer.titleEn}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                offerBanner: { ...offer, titleEn: e.target.value },
                              },
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          ഓഫർ തലക്കെട്ട് (Malayalam)
                        </label>
                        <input
                          type="text"
                          value={offer.titleMl}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                offerBanner: { ...offer, titleMl: e.target.value },
                              },
                            })
                          }
                          className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Valid Until
                        </label>
                        <input
                          type="date"
                          value={offer.validUntil}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                offerBanner: { ...offer, validUntil: e.target.value },
                              },
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Offer Subtitle (EN)
                        </label>
                        <input
                          type="text"
                          value={offer.subtitleEn}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                offerBanner: { ...offer, subtitleEn: e.target.value },
                              },
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={retailCfg.highlightReviewBooster}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                highlightReviewBooster: e.target.checked,
                              },
                            })
                          }
                        />
                        Highlight 1-Tap Google Review Booster
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={retailCfg.showInstagramCard}
                          onChange={(e) =>
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                showInstagramCard: e.target.checked,
                              },
                            })
                          }
                        />
                        Show Instagram Link Card
                      </label>
                    </div>

                    {/* Social Media / Online Store Mode (connect + order request, no cart) */}
                    <div className="space-y-3 rounded-2xl border border-pink-200 bg-pink-50/50 p-4">
                      <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-900">
                        <input
                          type="checkbox"
                          checked={Boolean(retailCfg.onlineStore?.enabled)}
                          onChange={(e) => {
                            const cur = retailCfg.onlineStore || {
                              enabled: false,
                              headlineEn: "Order from our Social Store",
                              headlineMl: "സോഷ്യൽ മീഡിയ സ്റ്റോറിൽ നിന്ന് ഓർഡർ ചെയ്യൂ",
                              deliveryNoteEn:
                                "All-Kerala delivery · Message us on WhatsApp to confirm stock & delivery.",
                              deliveryNoteMl: "",
                              acceptCod: true,
                              acceptUpi: true,
                              facebookUrl: "",
                              youtubeUrl: "",
                            };
                            updateBiz("templateConfig", {
                              ...business.templateConfig,
                              retail_cafe_salon: {
                                ...retailCfg,
                                onlineStore: { ...cur, enabled: e.target.checked },
                              },
                            });
                          }}
                        />
                        Enable Online Store / Social Media Shop Mode (WhatsApp Order Requests — no cart)
                      </label>

                      {retailCfg.onlineStore?.enabled && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Storefront Headline (EN)
                            </label>
                            <input
                              type="text"
                              value={retailCfg.onlineStore.headlineEn}
                              onChange={(e) =>
                                updateBiz("templateConfig", {
                                  ...business.templateConfig,
                                  retail_cafe_salon: {
                                    ...retailCfg,
                                    onlineStore: {
                                      ...retailCfg.onlineStore!,
                                      headlineEn: e.target.value,
                                    },
                                  },
                                })
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              തലക്കെട്ട് (Malayalam)
                            </label>
                            <input
                              type="text"
                              value={retailCfg.onlineStore.headlineMl}
                              onChange={(e) =>
                                updateBiz("templateConfig", {
                                  ...business.templateConfig,
                                  retail_cafe_salon: {
                                    ...retailCfg,
                                    onlineStore: {
                                      ...retailCfg.onlineStore!,
                                      headlineMl: e.target.value,
                                    },
                                  },
                                })
                              }
                              className="lang-ml w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Delivery &amp; Ordering Note (EN)
                            </label>
                            <input
                              type="text"
                              value={retailCfg.onlineStore.deliveryNoteEn}
                              onChange={(e) =>
                                updateBiz("templateConfig", {
                                  ...business.templateConfig,
                                  retail_cafe_salon: {
                                    ...retailCfg,
                                    onlineStore: {
                                      ...retailCfg.onlineStore!,
                                      deliveryNoteEn: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="All-Kerala delivery · Message on WhatsApp to confirm size & stock."
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              Facebook Page URL (optional)
                            </label>
                            <input
                              type="url"
                              value={retailCfg.onlineStore.facebookUrl}
                              onChange={(e) =>
                                updateBiz("templateConfig", {
                                  ...business.templateConfig,
                                  retail_cafe_salon: {
                                    ...retailCfg,
                                    onlineStore: {
                                      ...retailCfg.onlineStore!,
                                      facebookUrl: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="https://facebook.com/..."
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-slate-700">
                              YouTube Channel URL (optional)
                            </label>
                            <input
                              type="url"
                              value={retailCfg.onlineStore.youtubeUrl}
                              onChange={(e) =>
                                updateBiz("templateConfig", {
                                  ...business.templateConfig,
                                  retail_cafe_salon: {
                                    ...retailCfg,
                                    onlineStore: {
                                      ...retailCfg.onlineStore!,
                                      youtubeUrl: e.target.value,
                                    },
                                  },
                                })
                              }
                              placeholder="https://youtube.com/..."
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                            />
                          </div>
                          <div className="flex flex-wrap gap-4 sm:col-span-2">
                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={retailCfg.onlineStore.acceptUpi}
                                onChange={(e) =>
                                  updateBiz("templateConfig", {
                                    ...business.templateConfig,
                                    retail_cafe_salon: {
                                      ...retailCfg,
                                      onlineStore: {
                                        ...retailCfg.onlineStore!,
                                        acceptUpi: e.target.checked,
                                      },
                                    },
                                  })
                                }
                              />
                              UPI Accepted badge
                            </label>
                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                              <input
                                type="checkbox"
                                checked={retailCfg.onlineStore.acceptCod}
                                onChange={(e) =>
                                  updateBiz("templateConfig", {
                                    ...business.templateConfig,
                                    retail_cafe_salon: {
                                      ...retailCfg,
                                      onlineStore: {
                                        ...retailCfg.onlineStore!,
                                        acceptCod: e.target.checked,
                                      },
                                    },
                                  })
                                }
                              />
                              COD Available badge
                            </label>
                          </div>
                          <p className="text-[11px] text-slate-600 sm:col-span-2">
                            Add products with photos &amp; prices under the <strong>Services</strong> tab.
                            Each item gets a direct <strong>Order Request</strong> button connecting buyers to your WhatsApp — no payment checkout needed.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB: SERVICES */}
            {tab === "services" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-600">
                    Add services, treatments, or menu items with prices or &ldquo;Ask for quote&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setServices((prev) => [
                        ...prev,
                        {
                          id: `tmp-${Date.now()}`,
                          businessId: business.id,
                          nameEn: "New Service",
                          nameMl: "",
                          descriptionEn: "",
                          descriptionMl: "",
                          priceInr: null,
                          askForQuote: business.templateId === "service_msme",
                          imageUrl: "",
                          sortOrder: prev.length,
                          isActive: true,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Item
                  </button>
                </div>

                {services.map((srv, idx) => (
                  <div
                    key={srv.id}
                    className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">
                        #{idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setServices((p) => moveItem(p, idx, -1))}
                          className="rounded-lg p-1 text-slate-500 hover:bg-white"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setServices((p) => moveItem(p, idx, 1))}
                          className="rounded-lg p-1 text-slate-500 hover:bg-white"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setServices((p) => p.filter((_, i) => i !== idx))}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={srv.nameEn}
                        onChange={(e) => {
                          const next = [...services];
                          next[idx] = { ...srv, nameEn: e.target.value };
                          setServices(next);
                        }}
                        placeholder="Service name (EN)"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-emerald-600"
                      />
                      <input
                        type="text"
                        value={srv.nameMl}
                        onChange={(e) => {
                          const next = [...services];
                          next[idx] = { ...srv, nameMl: e.target.value };
                          setServices(next);
                        }}
                        placeholder="പേര് (Malayalam)"
                        className="lang-ml rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-600"
                      />
                      <input
                        type="text"
                        value={srv.descriptionEn}
                        onChange={(e) => {
                          const next = [...services];
                          next[idx] = { ...srv, descriptionEn: e.target.value };
                          setServices(next);
                        }}
                        placeholder="Short description (EN)"
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-600 sm:col-span-2"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="number"
                        disabled={srv.askForQuote}
                        value={srv.priceInr ?? ""}
                        onChange={(e) => {
                          const next = [...services];
                          next[idx] = {
                            ...srv,
                            priceInr: e.target.value ? Number(e.target.value) : null,
                          };
                          setServices(next);
                        }}
                        placeholder="Price (₹)"
                        className="w-28 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none disabled:opacity-50"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={srv.askForQuote}
                          onChange={(e) => {
                            const next = [...services];
                            next[idx] = { ...srv, askForQuote: e.target.checked };
                            setServices(next);
                          }}
                        />
                        Ask for quote
                      </label>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                        <Upload className="h-3 w-3" />
                        {uploading === srv.id ? "Uploading…" : srv.imageUrl ? "Change Photo" : "Add Photo"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(e.target.files?.[0], srv.id, (u) => {
                              setServices((prev) =>
                                prev.map((s) => (s.id === srv.id ? { ...s, imageUrl: u } : s))
                              );
                            }, 500)
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB: PORTFOLIO */}
            {tab === "portfolio" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-600">
                    Images are automatically compressed to fast WebP before uploading.
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading === "gallery" ? "Uploading…" : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(
                          e.target.files?.[0],
                          "gallery",
                          (u) =>
                            setGallery((prev) => [
                              ...prev,
                              {
                                id: `tmp-${Date.now()}`,
                                businessId: business.id,
                                imageUrl: u,
                                captionEn: "",
                                captionMl: "",
                                tag: "",
                                sortOrder: prev.length,
                              },
                            ]),
                          900
                        )
                      }
                    />
                  </label>
                </div>

                {gallery.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                    No portfolio photos yet. Upload project, clinic, or menu photos above.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {gallery.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
                      >
                        <img
                          src={photo.imageUrl}
                          alt={photo.captionEn || "Portfolio"}
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <div className="space-y-2 p-3">
                          <input
                            type="text"
                            value={photo.captionEn}
                            onChange={(e) => {
                              const next = [...gallery];
                              next[idx] = { ...photo, captionEn: e.target.value };
                              setGallery(next);
                            }}
                            placeholder="Caption (EN)"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={photo.tag}
                              onChange={(e) => {
                                const next = [...gallery];
                                next[idx] = { ...photo, tag: e.target.value };
                                setGallery(next);
                              }}
                              placeholder="Tag (e.g., Kitchen)"
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setGallery((p) => p.filter((_, i) => i !== idx))}
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                              aria-label="Remove photo"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: CONTACT & HOURS */}
            {tab === "contact" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                    <input
                      type="tel"
                      value={business.phone}
                      onChange={(e) => updateBiz("phone", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">WhatsApp</label>
                    <input
                      type="tel"
                      value={business.whatsapp}
                      onChange={(e) => updateBiz("whatsapp", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Instagram URL</label>
                    <input
                      type="url"
                      value={business.instagramUrl}
                      onChange={(e) => updateBiz("instagramUrl", e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">External Catalog URL</label>
                    <input
                      type="url"
                      value={business.catalogUrl}
                      onChange={(e) => updateBiz("catalogUrl", e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Google Maps Link</label>
                    <input
                      type="url"
                      value={business.mapsUrl}
                      onChange={(e) => updateBiz("mapsUrl", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Address (EN)</label>
                    <input
                      type="text"
                      value={business.addressEn}
                      onChange={(e) => updateBiz("addressEn", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">വിലാസം (Malayalam)</label>
                    <input
                      type="text"
                      value={business.addressMl}
                      onChange={(e) => updateBiz("addressMl", e.target.value)}
                      className="lang-ml w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-bold text-slate-700">Weekly Hours (IST)</p>
                  <div className="space-y-2">
                    {DAY_ORDER.map((day) => {
                      const d = business.hours[day];
                      return (
                        <div
                          key={day}
                          className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <span className="w-10 font-bold text-slate-800">
                            {UI_STRINGS.en.days[day]}
                          </span>
                          <label className="inline-flex items-center gap-1 text-slate-600">
                            <input
                              type="checkbox"
                              checked={d.closed}
                              onChange={(e) =>
                                updateBiz("hours", {
                                  ...business.hours,
                                  [day]: { ...d, closed: e.target.checked },
                                })
                              }
                            />
                            Closed
                          </label>
                          {!d.closed && (
                            <div className="ml-auto flex items-center gap-1.5">
                              <input
                                type="time"
                                value={d.open}
                                onChange={(e) =>
                                  updateBiz("hours", {
                                    ...business.hours,
                                    [day]: { ...d, open: e.target.value },
                                  })
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                              />
                              <span>–</span>
                              <input
                                type="time"
                                value={d.close}
                                onChange={(e) =>
                                  updateBiz("hours", {
                                    ...business.hours,
                                    [day]: { ...d, close: e.target.value },
                                  })
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: UPI, REVIEWS & PUBLISH */}
            {tab === "publish" && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      UPI ID (auto-generates QR)
                    </label>
                    <input
                      type="text"
                      value={business.upiId}
                      onChange={(e) => updateBiz("upiId", e.target.value)}
                      placeholder="yourclinic@okaxis"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Or Upload Own UPI QR Image
                    </label>
                    <label className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-3.5 w-3.5" />
                      {uploading === "upi" ? "Uploading…" : business.upiQrUrl ? "Replace UPI QR" : "Upload QR Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageUpload(e.target.files?.[0], "upi", (u) => updateBiz("upiQrUrl", u), 600)
                        }
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Google Review Direct Link
                  </label>
                  <input
                    type="url"
                    value={business.googleReviewUrl}
                    onChange={(e) => updateBiz("googleReviewUrl", e.target.value)}
                    placeholder="https://g.page/r/.../review"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Custom Page Link (dynamic QR <code>/q/{business.shortCode}</code> never changes!)
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3">
                    <span className="text-xs font-semibold text-slate-400">
                      {SITE_CONFIG.domainLabel}/
                    </span>
                    <input
                      type="text"
                      value={business.slug}
                      onChange={(e) => updateBiz("slug", slugifyName(e.target.value))}
                      className="w-full bg-transparent py-2 pl-0.5 text-sm font-semibold text-slate-900 outline-none"
                    />
                  </div>
                  {!slugState.available && (
                    <p className="mt-1 text-xs font-semibold text-rose-600">{slugState.error}</p>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
                  <input
                    type="checkbox"
                    checked={business.isPublished}
                    onChange={(e) => updateBiz("isPublished", e.target.checked)}
                  />
                  Published (visible publicly to customers)
                </label>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Live Mobile Phone Preview */}
        <div
          className={cn(
            "lg:sticky lg:top-6",
            mobilePane === "edit" && "hidden lg:block"
          )}
        >
          <div className="mx-auto max-w-[380px] rounded-[2.4rem] border-[8px] border-slate-900 bg-slate-900 p-1.5 shadow-2xl">
            <div className="mx-auto mb-1.5 h-1.5 w-20 rounded-full bg-slate-700" />
            <div className="h-[680px] overflow-y-auto rounded-[1.8rem] bg-slate-50">
              <ProfileRenderer
                business={business}
                services={services}
                gallery={gallery}
                previewMode
              />
            </div>
          </div>
          <p className="mt-2.5 text-center text-[11px] font-medium text-slate-500">
            Live Mobile Preview (360px scale)
          </p>
        </div>
      </div>
    </div>
  );
}
