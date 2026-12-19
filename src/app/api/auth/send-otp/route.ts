import { NextResponse } from "next/server";
import { z } from "zod";
import { getOtpProvider, isDevOtpEnabled } from "@/lib/auth";
import { checkRateLimit, checkSameOrigin, getClientIp } from "@/lib/security";
import { normalizeWhatsappNumber } from "@/lib/utils";

const schema = z.object({
  phone: z.string().min(10).max(20),
});

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`otp-send-ip:${ip}`, 10, 60_000 * 15);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait before trying again." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid mobile number" }, { status: 400 });
    }
    const digits = normalizeWhatsappNumber(parsed.data.phone);
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json({ error: "Enter a valid mobile number" }, { status: 400 });
    }
    const phone = `+${digits}`;

    const phoneLimit = checkRateLimit(`otp-send-phone:${phone}`, 5, 60_000 * 15);
    if (!phoneLimit.allowed) {
      return NextResponse.json(
        { error: "Too many codes sent to this number. Please try later." },
        { status: 429, headers: { "Retry-After": String(phoneLimit.retryAfterSec) } }
      );
    }

    if (!isDevOtpEnabled()) {
      return NextResponse.json(
        {
          error:
            "SMS/WhatsApp OTP provider is not configured in production yet. Connect MSG91 or Supabase Auth before live launch.",
        },
        { status: 503 }
      );
    }

    const result = await getOtpProvider().sendOtp(phone);
    return NextResponse.json({
      ok: true,
      phone,
      sent: result.sent,
      ...(isDevOtpEnabled() && result.devHint ? { devHint: result.devHint } : {}),
    });
  } catch {
    return NextResponse.json({ error: "Could not send OTP" }, { status: 500 });
  }
}
