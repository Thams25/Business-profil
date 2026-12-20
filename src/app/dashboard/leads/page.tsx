import { redirect } from "next/navigation";
import { LeadsClient } from "@/components/LeadsClient";
import { getServerSession } from "@/lib/auth";
import { listEnquiriesAsync, listOwnerBusinessesAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LeadsPage(context: {
  searchParams: Promise<{ business?: string }>;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login?next=/dashboard/leads");

  const { business: bizParam } = await context.searchParams;
  const businesses = await listOwnerBusinessesAsync(session.userId, session.role);
  const active = businesses.find((b) => b.id === bizParam) || businesses[0];
  if (!active) redirect("/onboarding");

  const enquiries = await listEnquiriesAsync(active.id);
  return <LeadsClient business={active} initialEnquiries={enquiries} />;
}
