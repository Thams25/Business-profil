"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  Inbox,
  MessageCircle,
  MousePointerClick,
  PencilRuler,
  QrCode,
  Star,
} from "lucide-react";
import { TEMPLATE_DEFINITIONS } from "@/config/templates";
import { buildWhatsappUrl } from "@/lib/utils";
import type { BusinessProfile } from "@/types/profile";

interface DashboardHomeClientProps {
  business: BusinessProfile;
  metrics: {
    pageViews: number;
    qrScans: number;
    callTaps: number;
    whatsappTaps: number;
    mapTaps: number;
    reviewTaps: number;
    instagramTaps: number;
    enquiriesTotal: number;
    enquiriesNew: number;
  };
  baseUrl: string;
}

export function DashboardHomeClient({
  business,
  metrics,
  baseUrl,
}: DashboardHomeClientProps) {
  const [copied, setCopied] = useState(false);
  const publicUrl = `${baseUrl}/${business.slug}`;
  const shortQrUrl = `${baseUrl}/q/${business.shortCode}`;
  const tpl = TEMPLATE_DEFINITIONS[business.templateId];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(publicUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const shareWa = buildWhatsappUrl(
    "",
    `Visit ${business.nameEn} online — view services, timings, pay via UPI or enquire:\n${publicUrl}`
  );

  const stats = [
    { label: "Page Views", value: metrics.pageViews, icon: Eye, tone: "text-sky-700 bg-sky-50" },
    { label: "QR Scans", value: metrics.qrScans, icon: QrCode, tone: "text-emerald-700 bg-emerald-50" },
    { label: "Button Taps", value: metrics.callTaps + metrics.whatsappTaps + metrics.mapTaps + metrics.instagramTaps, icon: MousePointerClick, tone: "text-indigo-700 bg-indigo-50" },
    { label: "Review Taps", value: metrics.reviewTaps, icon: Star, tone: "text-amber-700 bg-amber-50" },
    { label: "Total Leads", value: metrics.enquiriesTotal, icon: Inbox, tone: "text-rose-700 bg-rose-50" },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
            {tpl.badgeEn}
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900">
            {business.nameEn}
          </h1>
          <p className="text-xs text-slate-500">
            {business.isPublished ? "Live & accepting enquiries" : "Draft (hidden from public)"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/${business.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-card hover:bg-slate-50"
          >
            View Live Page
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={`/dashboard/builder?business=${encodeURIComponent(business.id)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            <PencilRuler className="h-3.5 w-3.5" />
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Share & Dynamic QR Card */}
      <div className="grid grid-cols-1 gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-card md:grid-cols-[1fr_auto] md:items-center">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Share Your Mini-Website
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Your QR points to permanent link <code>/q/{business.shortCode}</code> — edit your
              page or slug anytime without reprinting standees.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2">
            <span className="min-w-0 flex-1 truncate px-2 text-xs font-semibold text-slate-800">
              {publicUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <a
              href={shareWa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Share
            </a>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/dashboard/qr?business=${encodeURIComponent(business.id)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <QrCode className="h-3.5 w-3.5 text-emerald-700" />
              Download QR &amp; Standee
            </Link>
            <Link
              href={`/dashboard/leads?business=${encodeURIComponent(business.id)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Inbox className="h-3.5 w-3.5 text-rose-600" />
              Leads Inbox
              {metrics.enquiriesNew > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {metrics.enquiriesNew} new
                </span>
              )}
            </Link>
          </div>
        </div>

        <Link
          href={`/dashboard/qr?business=${encodeURIComponent(business.id)}`}
          className="mx-auto flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-3 transition hover:shadow-soft"
        >
          <img
            src={`/api/qr?format=svg&data=${encodeURIComponent(shortQrUrl)}`}
            alt="Dynamic QR Code"
            className="h-28 w-28 rounded-xl bg-white p-1.5"
          />
          <span className="mt-1.5 text-[10px] font-bold text-slate-600">
            Tap for Print Studio
          </span>
        </Link>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card"
          >
            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${s.tone}`}>
              <s.icon className="h-4 w-4" />
            </span>
            <p className="mt-2.5 text-2xl font-extrabold text-slate-900">{s.value}</p>
            <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
