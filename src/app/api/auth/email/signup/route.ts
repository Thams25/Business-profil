import { NextResponse } from "next/server";
import { z } from "zod";
import {
  encodeSession,
  getSessionCookieName,
  getSessionMaxAgeSec,
  hashPassword,
  isConfiguredAdminEmail,
} from "@/lib/auth";
import {
  generateVerificationToken,
  isEmailConfigured,
  sendAccountVerificationEmail,
} from "@/lib/email";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { getRequestBaseUrl } from "@/lib/request-url";
import { checkRateLimit, checkSameOrigin, getClientIp } from "@/lib/security";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  name: z.string().trim().min(2, "Please enter your name").max(100),
});

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  if (!isNeonConfigured()) {
    return NextResponse.json(
      { error: "Neon Postgres database is not configured (set DATABASE_URL)." },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(`email-signup:${ip}`, 10, 60_000 * 15);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many signup attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Please check your details" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const sql = getSql();
    const existing = await sql`SELECT id FROM public.users WHERE lower(email) = ${email} LIMIT 1`;
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(parsed.data.password);
    // Grant admin immediately only if no email verifier is active yet; otherwise wait until email verified
    const role: "owner" | "admin" =
      isConfiguredAdminEmail(email) && !isEmailConfigured() ? "admin" : "owner";

    const rows = await sql`
      INSERT INTO public.users (email, name, password_hash, role)
      VALUES (${email}, ${parsed.data.name}, ${passwordHash}, ${role})
      RETURNING id, email, name, role
    `;
    const user = rows[0] as { id: string; email: string; name: string; role: "owner" | "admin" };

    // Send account confirmation email if RESEND_API_KEY is configured and verification columns exist
    let verificationEmailSent = false;
    if (isEmailConfigured()) {
      try {
        const { raw, hash, expiresAt } = generateVerificationToken();
        await sql`
          UPDATE public.users
          SET email_verified = false,
              email_verify_token_hash = ${hash},
              email_verify_expires_at = ${expiresAt.toISOString()}
          WHERE id = ${user.id}
        `;
        const baseUrl = await getRequestBaseUrl();
        const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(raw)}`;
        const sent = await sendAccountVerificationEmail({
          to: user.email,
          name: user.name,
          verifyUrl,
        });
        verificationEmailSent = sent.sent;
      } catch {
        // Additive columns may not be migrated yet — do not block signup
      }
    }

    const token = encodeSession({
      userId: user.id,
      phone: "",
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const isHttps =
      process.env.NODE_ENV === "production" ||
      req.headers.get("x-forwarded-proto") === "https";

    const res = NextResponse.json({
      ok: true,
      verificationEmailSent,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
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
    return NextResponse.json({ error: "Account creation failed" }, { status: 500 });
  }
}
