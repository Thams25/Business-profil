import { NextResponse } from "next/server";
import { z } from "zod";
import {
  encodeMfaPendingCookie,
  encodeSession,
  getMfaCookieName,
  getSessionCookieName,
  getSessionMaxAgeSec,
  hashPassword,
  isConfiguredAdminEmail,
  verifyPassword,
} from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { checkRateLimit, checkSameOrigin, getClientIp } from "@/lib/security";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(6, "Enter your password").max(128),
});

// Precomputed dummy hash so unknown-email logins run scrypt too (blocks timing user enumeration)
const DUMMY_HASH = hashPassword("timing-equalizer-never-matches-any-user");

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
  const ipLimit = checkRateLimit(`email-login-ip:${ip}`, 20, 60_000 * 10);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSec) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const emailLimit = checkRateLimit(`email-login-acct:${email}`, 8, 60_000 * 15);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Too many attempts for this email. Please wait 15 minutes." },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfterSec) } }
      );
    }

    const sql = getSql();
    let rows: Array<Record<string, unknown>> = [];
    let hasSecurityCols = true;

    try {
      rows = (await sql`
        SELECT id, email, phone, name, password_hash, role, email_verified, mfa_enabled
        FROM public.users
        WHERE lower(email) = ${email}
        LIMIT 1
      `) as Array<Record<string, unknown>>;
    } catch {
      hasSecurityCols = false;
      rows = (await sql`
        SELECT id, email, phone, name, password_hash, role
        FROM public.users
        WHERE lower(email) = ${email}
        LIMIT 1
      `) as Array<Record<string, unknown>>;
    }

    const user = rows[0];
    const storedHash = user ? String(user.password_hash || "") : DUMMY_HASH;
    const passwordOk = verifyPassword(parsed.data.password, storedHash);

    if (!user || !passwordOk) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const userEmail = String(user.email || "");
    const userPhone = String(user.phone || "");
    const userId = String(user.id);
    const userName = String(user.name || "Business Owner");
    const emailVerified = hasSecurityCols ? Boolean(user.email_verified) : true;
    const mfaEnabled = hasSecurityCols ? Boolean(user.mfa_enabled) : false;

    // Require email verification before granting admin if email provider is active
    const canBeAdmin = isConfiguredAdminEmail(userEmail) && (!isEmailConfigured() || emailVerified);
    const effectiveRole: "owner" | "admin" = canBeAdmin
      ? "admin"
      : user.role === "admin" && process.env.NODE_ENV !== "production"
      ? "admin"
      : "owner";

    const isHttps =
      process.env.NODE_ENV === "production" ||
      req.headers.get("x-forwarded-proto") === "https";

    // Step 2 required if user has TOTP MFA enabled
    if (mfaEnabled) {
      const pendingToken = encodeMfaPendingCookie({
        userId,
        email: userEmail,
        phone: userPhone,
        name: userName,
        role: effectiveRole,
      });
      const res = NextResponse.json({ ok: true, mfaRequired: true });
      res.cookies.set(getMfaCookieName(), pendingToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/",
        maxAge: 300, // 5 minutes
      });
      return res;
    }

    const token = encodeSession({
      userId,
      phone: userPhone || userEmail,
      email: userEmail,
      name: userName,
      role: effectiveRole,
    });

    const res = NextResponse.json({
      ok: true,
      mfaRequired: false,
      user: { id: userId, email: userEmail, name: userName, role: effectiveRole },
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
    return NextResponse.json({ error: "Sign in failed" }, { status: 500 });
  }
}
