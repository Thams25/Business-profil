import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 text-slate-800">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {SITE_CONFIG.name}
      </Link>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Privacy Policy</h1>
      <p className="mt-2 text-xs text-slate-500">Last updated: December 2026</p>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-700">
        <p>
          {SITE_CONFIG.name} collects only the minimum information required to publish your
          business mini-website and deliver customer enquiries to your dashboard.
        </p>
        <h2 className="font-bold text-slate-900">1. Customer Enquiries</h2>
        <p>
          When a visitor submits an enquiry form (name, phone number, optional service/slot,
          and message), it is stored solely so the business owner can follow up. For healthcare
          clinics, please do not submit sensitive medical records or diagnostic reports.
        </p>
        <h2 className="font-bold text-slate-900">2. Payments (UPI Display Only)</h2>
        <p>
          {SITE_CONFIG.name} does not process or hold customer payments. UPI QR codes display
          the business owner&apos;s own UPI address directly.
        </p>
        <h2 className="font-bold text-slate-900">3. Data Export &amp; Deletion</h2>
        <p>
          In line with India&apos;s Digital Personal Data Protection (DPDP) principles, business
          owners can export all profile and enquiry data as JSON/CSV or permanently delete their
          profile from Dashboard → Settings at any time.
        </p>
      </div>
    </div>
  );
}
