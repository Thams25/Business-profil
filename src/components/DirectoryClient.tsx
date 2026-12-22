"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  MessageCircle,
  QrCode,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { getAccentPreset } from "@/config/site";
import { TEMPLATE_DEFINITIONS } from "@/config/templates";
import {
  buildWhatsappUrl,
  cn,
  getOpenStatus,
  safeImageSrc,
} from "@/lib/utils";
import type { DirectoryEntry } from "@/lib/db";
import type { BusinessProfile, TemplateId } from "@/types/profile";

interface DirectoryClientProps {
  entries: DirectoryEntry[];
  baseUrl: string;
}

type FilterKey = "all" | TemplateId | "online_store";

export function DirectoryClient({ entries, baseUrl }: DirectoryClientProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [qrBiz, setQrBiz] = useState<BusinessProfile | null>(null);
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter(({ business, serviceKeywords }) => {
      const hasOnlineStore =
        business.templateId === "retail_cafe_salon" &&
        Boolean(business.templateConfig.retail_cafe_salon.onlineStore?.enabled);

      if (filter === "online_store" && !hasOnlineStore) return false;
      if (
        filter !== "all" &&
        filter !== "online_store" &&
        business.templateId !== filter
      ) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        business.nameEn,
        business.nameMl,
        business.category,
        business.taglineEn,
        business.taglineMl,
        business.addressEn,
        business.addressMl,
        ...serviceKeywords,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [entries, query, filter]);

  const filterChips: Array<{ key: FilterKey; label: string }> = [
    { key: "all", label: `All (${entries.length})` },
    { key: "clinic", label: "Clinics" },
    { key: "service_msme", label: "Services & MSMEs" },
    { key: "retail_cafe_salon", label: "Retail, Cafes & Salons" },
    { key: "online_store", label: "Social / Online Stores" },
  ];

  const handleCopy = async (url: string) => {
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Search + Filters */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by shop name, service, product, or area (e.g., dental, T-shirts, East Fort)…"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-600 focus:bg-white"
          />
        </div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {filterChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilter(chip.key)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
                filter === chip.key
                  ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing <strong className="text-slate-800">{filtered.length}</strong> listed{" "}
          {filtered.length === 1 ? "business" : "businesses"}
        </span>
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="font-semibold text-emerald-700 hover:underline"
          >
            Clear search
          </button>
        )}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Search className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-800">No matching businesses found</p>
          <p className="mt-1 text-xs text-slate-500">
            Try a different keyword or switch the filter chip above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ business, serviceKeywords }) => {
            const accent = getAccentPreset(business.themeColor);
            const tpl = TEMPLATE_DEFINITIONS[business.templateId];
            const openStatus = getOpenStatus(business.hours);
            const hasOnlineStore =
              business.templateId === "retail_cafe_salon" &&
              Boolean(business.templateConfig.retail_cafe_salon.onlineStore?.enabled);
            const waUrl = buildWhatsappUrl(
              business.whatsapp || business.phone,
              `Hi ${business.nameEn}, I found your business on the Listed Business directory.`
            );

            return (
              <article
                key={business.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-soft"
              >
                {/* Cover strip */}
                <Link href={`/${business.slug}`} className="relative block h-28 bg-slate-100">
                  {business.coverUrl ? (
                    <img
                      src={safeImageSrc(business.coverUrl)}
                      alt={business.nameEn}
                      loading="lazy"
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
                  <span
                    className={cn(
                      "absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm backdrop-blur-sm",
                      openStatus.isOpen
                        ? "bg-white/95 text-emerald-700"
                        : "bg-slate-900/75 text-white"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        openStatus.isOpen ? "bg-emerald-500" : "bg-slate-400"
                      )}
                    />
                    {openStatus.isOpen ? "Open" : "Closed"}
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-4">
                  <div className="-mt-9 mb-2 flex items-end justify-between">
                    {business.logoUrl ? (
                      <img
                        src={safeImageSrc(business.logoUrl)}
                        alt={business.nameEn}
                        className="h-14 w-14 rounded-2xl border-2 border-white bg-white object-cover shadow-md"
                      />
                    ) : (
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white text-base font-extrabold text-white shadow-md"
                        style={{ backgroundColor: accent.hex }}
                      >
                        {(business.nameEn || "B").slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="flex flex-wrap justify-end gap-1">
                      {hasOnlineStore && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-pink-700">
                          <ShoppingBag className="h-3 w-3" />
                          Online Store
                        </span>
                      )}
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{ backgroundColor: accent.soft, color: accent.hex }}
                      >
                        {business.category || tpl.nameEn}
                      </span>
                    </div>
                  </div>

                  <Link href={`/${business.slug}`} className="group">
                    <h2 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700">
                      {business.nameEn}
                    </h2>
                    {business.nameMl && (
                      <p className="lang-ml text-xs font-medium text-slate-500">
                        {business.nameMl}
                      </p>
                    )}
                  </Link>

                  {business.taglineEn && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {business.taglineEn}
                    </p>
                  )}

                  {business.addressEn && (
                    <p className="mt-2 flex items-start gap-1 text-[11px] text-slate-500">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="line-clamp-1">{business.addressEn}</span>
                    </p>
                  )}

                  {serviceKeywords.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {serviceKeywords.slice(0, 3).map((kw, i) => (
                        <span
                          key={i}
                          className="max-w-[160px] truncate rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto flex items-center gap-2 pt-4">
                    <Link
                      href={`/${business.slug}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                      style={{ backgroundColor: accent.hex }}
                    >
                      Open Listing
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      aria-label="WhatsApp"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setQrBiz(business)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      aria-label="Show dynamic QR code"
                    >
                      <QrCode className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Dynamic QR Modal */}
      {qrBiz && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setQrBiz(null)}
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="text-left">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Dynamic QR Code
                </p>
                <h3 className="text-base font-extrabold text-slate-900">{qrBiz.nameEn}</h3>
              </div>
              <button
                type="button"
                onClick={() => setQrBiz(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-auto mt-4 flex w-52 items-center justify-center rounded-2xl border border-slate-200 bg-white p-2.5">
              <img
                src={`/api/qr?format=svg&data=${encodeURIComponent(`${baseUrl}/q/${qrBiz.shortCode}`)}`}
                alt={`QR for ${qrBiz.nameEn}`}
                className="h-44 w-44"
              />
            </div>
            <p className="mt-2 truncate text-[11px] font-mono text-slate-500">
              {baseUrl.replace(/^https?:\/\//, "")}/q/{qrBiz.shortCode}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => handleCopy(`${baseUrl}/q/${qrBiz.shortCode}`)}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Link"}
              </button>
              <a
                href={`/api/qr?format=png&data=${encodeURIComponent(`${baseUrl}/q/${qrBiz.shortCode}`)}`}
                download={`${qrBiz.slug}-qr.png`}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-700 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <Download className="h-3.5 w-3.5" />
                PNG
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
