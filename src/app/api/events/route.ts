import { NextResponse } from "next/server";
import { z } from "zod";
import { getBusinessByIdAsync, recordAnalyticsEventAsync } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security";

const schema = z.object({
  businessId: z.string().min(1).max(64),
  eventType: z.enum([
    "page_view",
    "qr_scan",
    "call_tap",
    "whatsapp_tap",
    "map_tap",
    "review_tap",
    "instagram_tap",
    "catalog_tap",
    "upi_view",
    "enquiry_submit",
  ]),
  source: z.enum(["web", "qr"]).optional().default("web"),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`events:${ip}`, 40, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

    const bundle = await getBusinessByIdAsync(parsed.data.businessId);
    if (!bundle || !bundle.business.isPublished) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    await recordAnalyticsEventAsync(
      parsed.data.businessId,
      parsed.data.eventType,
      parsed.data.source
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
