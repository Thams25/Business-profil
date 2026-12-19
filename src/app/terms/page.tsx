import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 text-slate-800">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {SITE_CONFIG.name}
      </Link>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Terms of Use</h1>
      <p className="mt-2 text-xs text-slate-500">Last updated: December 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          By creating a business profile on {SITE_CONFIG.name}, you confirm that the business
          information, photos, prices, and UPI details you publish are accurate and authorized
          by you.
        </p>
        <p>
          {SITE_CONFIG.name} is not a medical record system, emergency service, or payment
          intermediary. Clinics remain responsible for all patient communication and care.
        </p>
        <p>
          Reserved system links cannot be claimed as profile URLs. We may remove profiles that
          host misleading, illegal, or abusive content.
        </p>
      </div>
    </div>
  );
}
