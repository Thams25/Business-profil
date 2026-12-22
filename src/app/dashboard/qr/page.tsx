import { redirect } from "next/navigation";
import { QrStudioClient } from "@/components/QrStudioClient";
import { getServerSession } from "@/lib/auth";
import { listOwnerBusinessesAsync } from "@/lib/db";
import { getRequestBaseUrl } from "@/lib/request-url";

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

  const baseUrl = await getRequestBaseUrl();
  return (
    <QrStudioClient
      business={active}
      baseUrl={baseUrl}
      welcome={welcome === "1"}
    />
  );
}
