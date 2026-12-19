import { redirect } from "next/navigation";
import { SettingsClient } from "@/components/SettingsClient";
import { getServerSession } from "@/lib/auth";
import { listOwnerBusinesses } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function SettingsPage(context: {
  searchParams: Promise<{ business?: string }>;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login?next=/dashboard/settings");

  const { business: bizParam } = await context.searchParams;
  const businesses = listOwnerBusinesses(session.userId, session.role);
  const active = businesses.find((b) => b.id === bizParam) || businesses[0];
  if (!active) redirect("/onboarding");

  return <SettingsClient business={active} userPhone={session.phone} />;
}
