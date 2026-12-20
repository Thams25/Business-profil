import { Suspense } from "react";
import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/DashboardNav";
import { getServerSession } from "@/lib/auth";
import { listOwnerBusinessesAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/dashboard");
  }

  const businesses = await listOwnerBusinessesAsync(session.userId, session.role);
  const activeBusinessId = businesses[0]?.id || "";

  return (
    <div className="min-h-screen bg-slate-50">
      <Suspense fallback={null}>
        <DashboardNav
          businesses={businesses}
          activeBusinessId={activeBusinessId}
          userName={session.name || session.phone}
          isAdmin={session.role === "admin"}
        />
      </Suspense>
      <div className="pb-20 lg:pl-64 lg:pb-8">{children}</div>
    </div>
  );
}
