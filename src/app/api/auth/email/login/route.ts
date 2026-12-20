import { NextResponse } from "next/server";
import { z } from "zod";
import {
  encodeSession,
  getSessionCookieName,
  getSessionMaxAgeSec,
  isConfiguredAdminEmail,
  verifyPassword,
} from "@/lib/auth";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { checkRateLimit, checkSameOrigin, getClientIp } from "@/lib/security";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(6, "Enter your password").max(128),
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
  const limit = checkRateLimit(`email-login:${ip}`, 15, 60_000 * 10);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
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
    const sql = getSql();
    const rows = await sql`
      SELECT id, email, phone, name, password_hash, role
      FROM public.users
      WHERE lower(email) = ${email}
      LIMIT 1
    `;

    const user = rows[0] as
      | {
          id: string;
          email: string;
          phone: string;
          name: string;
          password_hash: string;
          role: "owner" | "admin";
        }
      | undefined;

    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    // Re-check ADMIN_EMAILS allowlist in production
    const effectiveRole: "owner" | "admin" = isConfiguredAdminEmail(user.email)
      ? "admin"
      : user.role === "admin" && process.env.NODE_ENV !== "production"
      ? "admin"
      : "owner";

    const token = encodeSession({
      userId: user.id,
      phone: user.phone || user.email,
      email: user.email,
      name: user.name,
      role: effectiveRole,
    });

    const isHttps =
      process.env.NODE_ENV === "production" ||
      req.headers.get("x-forwarded-proto") === "https";

    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, email: user.email, name: user.name, role: effectiveRole },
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
