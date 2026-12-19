import { NextResponse } from "next/server";
import { z } from "zod";
import {
  encodeSession,
  getOtpProvider,
  getSessionCookieName,
  getSessionMaxAgeSec,
  isConfiguredAdminPhone,
  isDevOtpEnabled,
} from "@/lib/auth";
import { checkRateLimit, checkSameOrigin, getClientIp } from "@/lib/security";
import { findOrCreateUserByPhone } from "@/lib/store";
import { normalizeWhatsappNumber } from "@/lib/utils";

const schema = z.object({
  phone: z.string().min(10).max(20),
  code: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
  name: z.string().trim().max(100).optional(),
});

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`otp-verify-ip:${ip}`, 15, 60_000 * 15);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait and try again." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid OTP request" },
        { status: 400 }
      );
    }
    const digits = normalizeWhatsappNumber(parsed.data.phone);
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json({ error: "Enter a valid mobile number" }, { status: 400 });
    }
    const phone = `+${digits}`;

    const phoneLimit = checkRateLimit(`otp-verify-phone:${phone}`, 8, 60_000 * 15);
    if (!phoneLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts for this number. Please wait 15 minutes." },
        { status: 429, headers: { "Retry-After": String(phoneLimit.retryAfterSec) } }
      );
    }

    const check = await getOtpProvider().verifyOtp(phone, parsed.data.code);
    if (!check.valid) {
      return NextResponse.json(
        { error: check.reason || "Invalid or expired OTP code." },
        { status: 401 }
      );
    }

    const user = findOrCreateUserByPhone(phone, parsed.data.name);
    // In production, admin access strictly requires explicit ADMIN_PHONES allowlist
    const effectiveRole: "owner" | "admin" = isDevOtpEnabled()
      ? user.role
      : isConfiguredAdminPhone(phone)
      ? "admin"
      : "owner";

    const token = encodeSession({
      userId: user.id,
      phone: user.phone,
      name: user.name,
      role: effectiveRole,
    });

    const isHttps =
      process.env.NODE_ENV === "production" ||
      req.headers.get("x-forwarded-proto") === "https";

    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, phone: user.phone, name: user.name, role: effectiveRole },
    });
    res.cookies.set(getSessionCookieName(), token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: getSessionMaxAgeSec(),
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
