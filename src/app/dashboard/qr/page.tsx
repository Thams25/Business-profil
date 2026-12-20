import { redirect } from "next/navigation";
import { QrStudioClient } from "@/components/QrStudioClient";
import { SITE_CONFIG } from "@/config/site";
import { getServerSession } from "@/lib/auth";
import { listOwnerBusinessesAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function QrStudioPage(context: {
  searchParams: Promise<{ business?: string; welcome?: string }>;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login?next=/dashboard/qr");

  const { business: bizParam, welcome } = await context.searchParams;
  const businesses = await listOwnerBusinessesAsync(session.userId, session.role);
  const active = businesses.find((b) => b.id === bizParam) || businesses[0];
  if (!active) redirect("/onboarding");

  return (
    <QrStudioClient
      business={active}
      baseUrl={SITE_CONFIG.baseUrl}
      welcome={welcome === "1"}
    />
  );
}
