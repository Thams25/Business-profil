"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  PencilRuler,
  Plus,
  QrCode,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { cn } from "@/lib/utils";
import type { BusinessProfile } from "@/types/profile";

interface DashboardNavProps {
  businesses: BusinessProfile[];
  activeBusinessId: string;
  userName: string;
  isAdmin?: boolean;
}

export function DashboardNav({
  businesses,
  activeBusinessId,
  userName,
  isAdmin = false,
}: DashboardNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentBizId = searchParams.get("business") || activeBusinessId;
  const activeBiz = businesses.find((b) => b.id === currentBizId) || businesses[0];

  const withBiz = (href: string) =>
    currentBizId ? `${href}?business=${encodeURIComponent(currentBizId)}` : href;

  const navItems = [
    { href: "/dashboard", label: "Home", icon: LayoutDashboard },
    { href: "/dashboard/builder", label: "Builder", icon: PencilRuler },
    { href: "/dashboard/qr", label: "QR Code", icon: QrCode },
    { href: "/dashboard/leads", label: "Leads", icon: Inbox },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-xs font-extrabold text-white">
              LV
            </span>
            <span className="text-sm font-extrabold tracking-tight text-slate-900">
              {SITE_CONFIG.name}
            </span>
          </Link>
        </div>

        {/* Business Switcher (great for founder/concierge managing multiple clinics) */}
        {businesses.length > 0 && (
          <div className="border-b border-slate-100 p-4">
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Active Profile ({businesses.length})
            </label>
            <select
              value={activeBiz?.id || ""}
              onChange={(e) => router.push(`${pathname}?business=${encodeURIComponent(e.target.value)}`)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-600"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nameEn}
                </option>
              ))}
            </select>
            {activeBiz && (
              <Link
                href={`/${activeBiz.slug}`}
                target="_blank"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                Open /{activeBiz.slug}
                <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>
        )}

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={withBiz(item.href)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                  active
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <item.icon className={cn("h-4 w-4", active ? "text-emerald-700" : "text-slate-400")} />
                {item.label}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href="/dashboard/admin"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                pathname.startsWith("/dashboard/admin")
                  ? "bg-amber-50 text-amber-800"
                  : "text-amber-700 hover:bg-amber-50"
              )}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin Panel
            </Link>
          )}
          <Link
            href="/onboarding"
            className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            <Plus className="h-4 w-4 text-emerald-700" />
            New Business Profile
          </Link>
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-2">
            <p className="truncate text-xs font-semibold text-slate-700">{userName}</p>
            {isAdmin && (
              <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-800">
                Admin
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="no-print sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3.5 py-2.5 backdrop-blur-md lg:hidden">
        <Link href="/dashboard" className="flex shrink-0 items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-[11px] font-extrabold text-white">
            LV
          </span>
        </Link>
        {businesses.length > 0 && (
          <select
            value={activeBiz?.id || ""}
            onChange={(e) => router.push(`${pathname}?business=${encodeURIComponent(e.target.value)}`)}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nameEn}
              </option>
            ))}
          </select>
        )}
        {isAdmin && (
          <Link
            href="/dashboard/admin"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800"
            aria-label="Admin Panel"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
        )}
        <Link
          href="/onboarding"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"
          aria-label="New profile"
        >
          <Plus className="h-4 w-4" />
        </Link>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const active =
              item.href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={withBiz(item.href)}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 text-[10px] font-semibold transition",
                  active ? "text-emerald-700" : "text-slate-500"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
