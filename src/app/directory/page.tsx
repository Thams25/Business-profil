import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import { DirectoryClient } from "@/components/DirectoryClient";
import { SITE_CONFIG } from "@/config/site";
import { listPublishedDirectoryAsync } from "@/lib/db";
import { getRequestBaseUrl } from "@/lib/request-url";

export const dynamic = "force-dynamic";

export default async function DirectoryPage() {
  const [entries, baseUrl] = await Promise.all([
    listPublishedDirectoryAsync(),
    getRequestBaseUrl(),
  ]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-sm font-extrabold text-white shadow-sm">
              LV
            </span>
            <div className="leading-tight">
              <p className="text-sm font-extrabold tracking-tight text-slate-900">
                {SITE_CONFIG.name}
              </p>
              <p className="text-[10px] font-medium text-slate-500">Listed Business</p>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:text-sm"
            >
              Sign in
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-800 sm:text-sm"
            >
              List Your Business
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <Store className="h-3.5 w-3.5" />
            Listed Business Directory
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Discover local businesses, clinics &amp; social stores
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Search any shop, service, or product to open their mini-website, send a WhatsApp order request, or scan their dynamic QR.
          </p>
        </div>

        <DirectoryClient entries={entries} baseUrl={baseUrl} />
      </main>
    </div>
  );
}
