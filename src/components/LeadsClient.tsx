"use client";

import { useState } from "react";
import {
  Download,
  Inbox,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import { buildWhatsappUrl, cleanPhone, cn, relativeTime } from "@/lib/utils";
import type { BusinessProfile, Enquiry, LeadStatus } from "@/types/profile";

interface LeadsClientProps {
  business: BusinessProfile;
  initialEnquiries: Enquiry[];
}

const STATUS_META: Record<LeadStatus, { label: string; badge: string }> = {
  new: { label: "New", badge: "bg-sky-50 text-sky-700 border-sky-200" },
  contacted: { label: "Contacted", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  won: { label: "Won / Booked", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  lost: { label: "Closed", badge: "bg-slate-100 text-slate-600 border-slate-200" },
};

export function LeadsClient({ business, initialEnquiries }: LeadsClientProps) {
  const [enquiries, setEnquiries] = useState<Enquiry[]>(initialEnquiries);
  const [filter, setFilter] = useState<LeadStatus | "all">("all");
  const [templateLang, setTemplateLang] = useState<"en" | "ml">("en");

  const filtered =
    filter === "all" ? enquiries : enquiries.filter((e) => e.status === filter);

  const updateLead = async (
    enquiryId: string,
    patch: { status?: LeadStatus; notes?: string }
  ) => {
    setEnquiries((prev) =>
      prev.map((e) => (e.id === enquiryId ? { ...e, ...patch } : e))
    );
    await fetch(`/api/businesses/${business.id}/enquiries/${enquiryId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch(() => {});
  };

  const buildReplyUrl = (lead: Enquiry, type: "quote" | "review") => {
    if (type === "review" && business.googleReviewUrl) {
      const text =
        templateLang === "ml"
          ? `നമസ്കാരം ${lead.customerName}, ${business.nameMl || business.nameEn} സന്ദർശിച്ചതിന് നന്ദി! ഒരു ചെറിയ ഗൂഗിൾ റിവ്യൂ ഇവിടെ നൽകാം:\n${business.googleReviewUrl}`
          : `Hi ${lead.customerName}, thank you for visiting ${business.nameEn}! Would you mind leaving us a quick Google review?\n${business.googleReviewUrl}`;
      return buildWhatsappUrl(lead.customerPhone, text);
    }

    const text =
      templateLang === "ml"
        ? `നമസ്കാരം ${lead.customerName}, ${business.nameMl || business.nameEn}-ലേക്ക് ബന്ധപ്പെട്ടതിന് നന്ദി.${lead.serviceName ? ` (${lead.serviceName})` : ""}${lead.preferredSlot ? `\nതിരഞ്ഞെടുത്ത സമയം: ${lead.preferredSlot}` : ""}\nകൂടുതൽ വിവരങ്ങൾ താഴെ പങ്കിടാം.`
        : `Hi ${lead.customerName}, thanks for reaching out to ${business.nameEn}.${lead.serviceName ? ` Regarding: ${lead.serviceName}.` : ""}${lead.preferredSlot ? `\nPreferred slot: ${lead.preferredSlot}.` : ""}\nHere are the next details / estimate:`;
    return buildWhatsappUrl(lead.customerPhone, text);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Leads &amp; Enquiries</h1>
          <p className="text-xs text-slate-500">
            Stored safely in DB before notifications. Reply in 1 tap with prefilled WhatsApp templates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-slate-200/80 p-0.5 text-[11px] font-bold">
            {(["en", "ml"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setTemplateLang(l)}
                className={cn(
                  "rounded-lg px-2.5 py-1 transition",
                  templateLang === l ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
                )}
              >
                {l === "en" ? "EN Reply" : "ML Reply"}
              </button>
            ))}
          </div>
          <a
            href={`/api/businesses/${business.id}/export?format=csv`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {(["all", "new", "contacted", "won", "lost"] as const).map((st) => {
          const count =
            st === "all"
              ? enquiries.length
              : enquiries.filter((e) => e.status === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
                filter === st
                  ? "border-emerald-700 bg-emerald-700 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              {st === "all" ? "All" : STATUS_META[st].label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Inbox className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-slate-700">No enquiries here yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Share your QR code or page link to start capturing leads.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((lead) => (
            <article
              key={lead.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900">
                      {lead.customerName}
                    </h2>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                      {lead.source.replace("_", " ")}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {relativeTime(lead.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-slate-600">
                    {lead.customerPhone}
                    {lead.serviceName ? ` · ${lead.serviceName}` : ""}
                    {lead.preferredSlot ? ` · ${lead.preferredSlot}` : ""}
                  </p>
                </div>

                <select
                  value={lead.status}
                  onChange={(e) =>
                    updateLead(lead.id, { status: e.target.value as LeadStatus })
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-bold outline-none",
                    STATUS_META[lead.status].badge
                  )}
                >
                  {(["new", "contacted", "won", "lost"] as LeadStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>

              {lead.message && (
                <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
                  {lead.message}
                </p>
              )}

              <input
                type="text"
                defaultValue={lead.notes}
                onBlur={(e) => {
                  if (e.target.value !== lead.notes) {
                    updateLead(lead.id, { notes: e.target.value });
                  }
                }}
                placeholder="Add private follow-up note (auto-saves on blur)…"
                className="mt-2.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-600"
              />

              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`tel:${cleanPhone(lead.customerPhone)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call
                </a>
                <a
                  href={buildReplyUrl(lead, "quote")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp Reply
                </a>
                {business.googleReviewUrl && (
                  <a
                    href={buildReplyUrl(lead, "review")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
                  >
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    Ask Google Review
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
