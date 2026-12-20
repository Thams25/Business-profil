import { NextResponse } from "next/server";
import { getBusinessByShortCodeAsync, recordAnalyticsEventAsync } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  context: { params: Promise<{ shortCode: string }> }
) {
  const { shortCode } = await context.params;
  if (!/^[a-z0-9]{4,16}$/i.test(shortCode)) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  const business = await getBusinessByShortCodeAsync(shortCode);
  if (!business || !business.isPublished) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(business.slug)) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  await recordAnalyticsEventAsync(business.id, "qr_scan", "qr");
  const target = new URL(`/${business.slug}?src=qr`, req.url);
  return NextResponse.redirect(target, { status: 302 });
}
