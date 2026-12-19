import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { createEnquiry, getBusinessById } from "@/lib/store";
import { buildWhatsappUrl } from "@/lib/utils";
import { createEnquirySchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`enquiry:${ip}`, 10, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many enquiries. Please wait a minute and try again." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const parsed = createEnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your details." },
        { status: 400 }
      );
    }

    // Honeypot triggered — silently pretend success without polluting DB
    if (parsed.data.website) {
      return NextResponse.json({ ok: true, id: "noop", whatsappUrl: "#" }, { status: 201 });
    }

    const bundle = getBusinessById(parsed.data.businessId);
    if (!bundle || !bundle.business.isPublished) {
      return NextResponse.json({ error: "Business profile not found" }, { status: 404 });
    }

    // Store FIRST — never lose a customer lead even if downstream notifications fail
    const enquiry = createEnquiry({
      businessId: parsed.data.businessId,
      customerName: parsed.data.customerName,
      customerPhone: parsed.data.customerPhone,
      serviceId: parsed.data.serviceId,
      serviceName: parsed.data.serviceName,
      preferredSlot: parsed.data.preferredSlot,
      message: parsed.data.message,
      source: parsed.data.source,
    });

    const parts = [
      `Hi ${bundle.business.nameEn},`,
      `Name: ${enquiry.customerName}`,
      `Phone: ${enquiry.customerPhone}`,
    ];
    if (enquiry.serviceName) parts.push(`Service: ${enquiry.serviceName}`);
    if (enquiry.preferredSlot) parts.push(`Preferred Slot: ${enquiry.preferredSlot}`);
    if (enquiry.message) parts.push(`Message: ${enquiry.message}`);
    const whatsappUrl = buildWhatsappUrl(
      bundle.business.whatsapp || bundle.business.phone,
      parts.join("\n")
    );

    return NextResponse.json({ ok: true, enquiry, whatsappUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save enquiry" },
      { status: 500 }
    );
  }
}
