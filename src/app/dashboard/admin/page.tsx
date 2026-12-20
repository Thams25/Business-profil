import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, Inbox, PencilRuler, ShieldCheck, Users } from "lucide-react";
import { TEMPLATE_DEFINITIONS } from "@/config/templates";
import { getServerSession } from "@/lib/auth";
import { getAdminOverviewAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession();
  if (!session) redirect("/login?next=/dashboard/admin");
  if (session.role !== "admin") redirect("/dashboard");

  const overview = await getAdminOverviewAsync();

  const stats = [
    { label: "Total Owners", value: overview.totalUsers, icon: Users },
    { label: "Total Profiles", value: overview.totalBusinesses, icon: ShieldCheck },
    { label: "Published Live", value: overview.publishedBusinesses, icon: ExternalLink },
    { label: "Total Leads", value: overview.totalLeads, icon: Inbox },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            Founder Admin Access
          </span>
          <h1 className="mt-1.5 text-2xl font-extrabold text-slate-900">
            All Businesses Overview
          </h1>
          <p className="text-xs text-slate-500">
            Signed in as {session.email || session.phone} — manage any profile or lead across all owners.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <s.icon className="h-4 w-4 text-emerald-700" />
            <p className="mt-2 text-2xl font-extrabold text-slate-900">{s.value}</p>
            <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Business</th>
                <th className="px-4 py-3">Template</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Leads</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.businesses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No business profiles created yet.
                  </td>
                </tr>
              ) : (
                overview.businesses.map((biz) => {
                  const tpl = TEMPLATE_DEFINITIONS[biz.templateId];
                  return (
                    <tr key={biz.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{biz.nameEn}</p>
                        <p className="text-[11px] text-slate-500">/{biz.slug}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {tpl?.nameEn || biz.templateId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{biz.ownerName}</p>
                        <p className="text-[11px] text-slate-500">{biz.ownerEmail}</p>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{biz.leadsCount}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            biz.isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {biz.isPublished ? "Live" : "Draft"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/${biz.slug}`}
                            target="_blank"
                            className="rounded-lg border border-slate-200 px-2 py-1 font-semibold text-slate-700 hover:bg-white"
                          >
                            View
                          </Link>
                          <Link
                            href={`/dashboard/builder?business=${encodeURIComponent(biz.id)}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-100"
                          >
                            <PencilRuler className="h-3 w-3" />
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
