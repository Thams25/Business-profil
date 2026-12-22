import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileRenderer } from "@/components/ProfileRenderer";
import { SITE_CONFIG } from "@/config/site";
import { getBusinessBySlugAsync, recordAnalyticsEventAsync } from "@/lib/db";
import { getRequestBaseUrl } from "@/lib/request-url";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await context.params;
  const bundle = await getBusinessBySlugAsync(slug);
  if (!bundle || !bundle.business.isPublished) {
    return { title: `Not Found — ${SITE_CONFIG.name}` };
  }
  const { business } = bundle;
  return {
    title: `${business.nameEn} | ${business.category || SITE_CONFIG.name}`,
    description:
      business.taglineEn ||
      business.aboutEn ||
      `${business.nameEn} — Book, enquire, or pay via UPI.`,
    openGraph: {
      title: business.nameEn,
      description: business.taglineEn || SITE_CONFIG.taglineEn,
      type: "website",
    },
  };
}

export default async function PublicProfilePage(context: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ src?: string; lang?: string }>;
}) {
  const { slug } = await context.params;
  const { src, lang } = await context.searchParams;
  const bundle = await getBusinessBySlugAsync(slug);

  if (!bundle || !bundle.business.isPublished) {
    notFound();
  }

  const source = src === "qr" ? "qr" : "web";
  await recordAnalyticsEventAsync(bundle.business.id, "page_view", source).catch(() => {});

  const initialLang =
    lang === "ml" ? "ml" : lang === "en" ? "en" : bundle.business.defaultLang;

  const baseUrl = await getRequestBaseUrl();
  return (
    <div className="min-h-screen bg-slate-100">
      <ProfileRenderer
        business={bundle.business}
        services={bundle.services}
        gallery={bundle.gallery}
        initialLang={initialLang}
        source={source}
        baseUrl={baseUrl}
      />
    </div>
  );
}
