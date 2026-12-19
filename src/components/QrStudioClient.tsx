"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  QrCode,
  Star,
} from "lucide-react";
import { getAccentPreset, SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utils";
import type { BusinessProfile } from "@/types/profile";

interface QrStudioClientProps {
  business: BusinessProfile;
  baseUrl: string;
  welcome?: boolean;
}

export function QrStudioClient({ business, baseUrl, welcome }: QrStudioClientProps) {
  const [mode, setMode] = useState<"profile" | "review">("profile");
  const [copied, setCopied] = useState(false);

  const accent = getAccentPreset(business.themeColor);
  const dynamicQrUrl = `${baseUrl}/q/${business.shortCode}`;
  const publicUrl = `${baseUrl}/${business.slug}`;
  const targetData =
    mode === "review" && business.googleReviewUrl ? business.googleReviewUrl : dynamicQrUrl;

  const svgUrl = `/api/qr?format=svg&data=${encodeURIComponent(targetData)}&color=${encodeURIComponent(accent.hex)}`;
  const pngUrl = `/api/qr?format=png&data=${encodeURIComponent(targetData)}&color=${encodeURIComponent(accent.hex)}`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(dynamicQrUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
      {welcome && (
        <div className="no-print rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <strong>Your mini-website is live!</strong> Download your permanent QR code below
          or print the reception desk standee right away.
        </div>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">QR Code &amp; Standee Studio</h1>
          <p className="text-xs text-slate-500">
            Print-ready SVG/PNG assets powered by immutable link <code>/q/{business.shortCode}</code>.
          </p>
        </div>
        <div className="flex rounded-xl bg-slate-200/80 p-1">
          <button
            type="button"
            onClick={() => setMode("profile")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
              mode === "profile" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
            )}
          >
            <QrCode className="h-3.5 w-3.5" />
            Mini-Website QR
          </button>
          <button
            type="button"
            disabled={!business.googleReviewUrl}
            onClick={() => setMode("review")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition disabled:opacity-40",
              mode === "review" ? "bg-white text-amber-700 shadow-sm" : "text-slate-600"
            )}
          >
            <Star className="h-3.5 w-3.5" />
            Google Review QR
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_340px]">
        {/* Controls */}
        <div className="no-print space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
          <div>
            <p className="text-xs font-bold text-slate-700">Permanent QR Redirect Link</p>
            <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
              <code className="min-w-0 flex-1 truncate px-1 text-xs font-semibold text-slate-800">
                {dynamicQrUrl}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 shadow-sm hover:bg-slate-100"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500">
              Currently redirects to{" "}
              <Link href={`/${business.slug}`} target="_blank" className="font-semibold text-emerald-700 hover:underline">
                {publicUrl}
                <ExternalLink className="ml-0.5 inline h-3 w-3" />
              </Link>
              . Changing your slug or template will never break this QR.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <a
              href={pngUrl}
              download={`${business.slug}-${mode}-qr.png`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-800"
            >
              <Download className="h-4 w-4" />
              Download PNG (Screen)
            </a>
            <a
              href={svgUrl}
              download={`${business.slug}-${mode}-qr.svg`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Download SVG (Print Shop)
            </a>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Print Reception Desk Standee (A5)
          </button>

          {!business.googleReviewUrl && (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              Add your Google Review link in <strong>Builder → UPI &amp; Link</strong> to unlock
              the printable 1-Tap Google Review QR standee.
            </p>
          )}
        </div>

        {/* Printable Standee Preview */}
        <div className="mx-auto w-full max-w-[340px] rounded-3xl border-2 border-slate-200 bg-white p-6 text-center shadow-soft print:shadow-none">
          <div
            className="mx-auto mb-3 h-1.5 w-16 rounded-full"
            style={{ backgroundColor: mode === "review" ? "#f59e0b" : accent.hex }}
          />
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
            {mode === "review" ? "RATE US ON GOOGLE" : "SCAN FOR INSTANT ACCESS"}
          </p>
          <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">{business.nameEn}</h2>
          {business.nameMl && (
            <p className="lang-ml mt-0.5 text-sm font-semibold text-slate-600">
              {business.nameMl}
            </p>
          )}

          {mode === "review" ? (
            <div className="mt-2 flex justify-center gap-1 text-amber-400">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className="h-5 w-5 fill-amber-400" />
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-500">
              Services · WhatsApp · Booking · UPI
            </p>
          )}

          <div className="mx-auto mt-4 flex w-56 items-center justify-center rounded-2xl border-2 border-slate-100 bg-white p-3 shadow-sm">
            <img src={svgUrl} alt="Standee QR" className="h-48 w-48" />
          </div>

          <p className="lang-ml mt-4 text-xs font-semibold text-slate-700">
            {mode === "review"
              ? "നിങ്ങളുടെ അഭിപ്രായം പങ്കിടാൻ സ്കാൻ ചെയ്യൂ"
              : "വിവരങ്ങൾക്കും ബുക്കിംഗിനും സ്കാൻ ചെയ്യൂ"}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            {SITE_CONFIG.domainLabel}/{business.slug}
          </p>
        </div>
      </div>
    </div>
  );
}
