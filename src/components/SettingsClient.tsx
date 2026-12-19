"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import type { BusinessProfile } from "@/types/profile";

interface SettingsClientProps {
  business: BusinessProfile;
  userPhone: string;
}

export function SettingsClient({ business, userPhone }: SettingsClientProps) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (confirmDelete.trim().toLowerCase() !== business.slug.toLowerCase()) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/businesses/${business.id}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Settings &amp; Data Controls</h1>
        <p className="text-xs text-slate-500">
          Signed in as <strong>{userPhone}</strong> · Managing <strong>{business.nameEn}</strong>
        </p>
      </div>

      {/* Data Export */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <h2 className="text-base font-bold text-slate-900">Export Your Data</h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Download a complete backup of your business profile, services, portfolio, analytics,
          and customer enquiries anytime.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <a
            href={`/api/businesses/${business.id}/export?format=json`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            Download Full JSON
          </a>
          <a
            href={`/api/businesses/${business.id}/export?format=csv`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Download Leads CSV
          </a>
        </div>
        <div className="mt-3 flex gap-4 text-[11px] font-semibold text-slate-500">
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms of Use
          </Link>
        </div>
      </section>

      {/* Sign out */}
      <section className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Session</h2>
          <p className="text-xs text-slate-500">Sign out of this device.</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </section>

      {/* Danger Zone */}
      <section className="rounded-3xl border border-rose-200 bg-rose-50/60 p-5">
        <div className="flex items-center gap-2 text-rose-800">
          <Trash2 className="h-5 w-5" />
          <h2 className="text-base font-bold">Delete Profile &amp; Data</h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-rose-700">
          Permanently removes this business profile, its QR code link, services, portfolio,
          and all saved enquiries. Type <code>{business.slug}</code> to confirm.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
            placeholder={business.slug}
            className="flex-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500"
          />
          <button
            type="button"
            disabled={
              deleting || confirmDelete.trim().toLowerCase() !== business.slug.toLowerCase()
            }
            onClick={handleDelete}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-40"
          >
            {deleting ? "Deleting…" : "Delete Permanently"}
          </button>
        </div>
      </section>
    </div>
  );
}
