import Link from "next/link";
import { Plus } from "lucide-react";
import { DashboardHomeClient } from "@/components/DashboardHomeClient";
import { SeedDemosButton } from "@/components/SeedDemosButton";
import { getServerSession } from "@/lib/auth";
import { getBusinessMetricsAsync, listOwnerBusinessesAsync } from "@/lib/db";
import { isNeonConfigured } from "@/lib/neon";
import { getRequestBaseUrl } from "@/lib/request-url";

export const dynamic = "force-dynamic";

export default async function DashboardPage(context: {
  searchParams: Promise<{ business?: string }>;
}) {
  const session = await getServerSession();
  const { business: bizParam } = await context.searchParams;
  const businesses = session ? await listOwnerBusinessesAsync(session.userId, session.role) : [];
  const active = businesses.find((b) => b.id === bizParam) || businesses[0];

  if (!active) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-20 text-center">
        <h1 className="text-xl font-extrabold text-slate-900">Create your first profile</h1>
        <p className="mt-2 text-sm text-slate-600">
          Pick one of our 3 templates and launch your mini-website in under 10 minutes.
        </p>
        <Link
          href="/onboarding"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" />
          Start Setup Wizard
        </Link>
        {isNeonConfigured() && <SeedDemosButton />}
      </div>
    );
  }

  const metrics = await getBusinessMetricsAsync(active.id);
  const baseUrl = await getRequestBaseUrl();
  return (
    <DashboardHomeClient
      business={active}
      metrics={metrics}
      baseUrl={baseUrl}
    />
  );
}
