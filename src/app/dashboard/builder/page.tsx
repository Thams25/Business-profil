import { redirect } from "next/navigation";
import { BuilderClient } from "@/components/BuilderClient";
import { getServerSession } from "@/lib/auth";
import { getBusinessByIdAsync, listOwnerBusinessesAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function BuilderPage(context: {
  searchParams: Promise<{ business?: string }>;
}) {
  const session = await getServerSession();
  if (!session) redirect("/login?next=/dashboard/builder");

  const { business: bizParam } = await context.searchParams;
  const businesses = await listOwnerBusinessesAsync(session.userId, session.role);
  const active = businesses.find((b) => b.id === bizParam) || businesses[0];
  if (!active) redirect("/onboarding");

  const bundle = await getBusinessByIdAsync(active.id);
  if (!bundle) redirect("/onboarding");

  return (
    <BuilderClient
      initialBusiness={bundle.business}
      initialServices={bundle.services}
      initialGallery={bundle.gallery}
    />
  );
}
