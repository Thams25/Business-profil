import { NextResponse } from "next/server";
import { z } from "zod";
import {
  encodeSession,
  getMfaCookieName,
  getMfaPendingSession,
  getSessionCookieName,
  getSessionMaxAgeSec,
} from "@/lib/auth";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { checkRateLimit, checkSameOrigin, getClientIp } from "@/lib/security";
import { decryptSecret, matchBackupCodeIndex, verifyTotpCode } from "@/lib/totp";

const schema = z.object({
  code: z.string().trim().min(6, "Enter 6-digit code or backup code").max(16),
});

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const pending = await getMfaPendingSession();
  if (!pending) {
    return NextResponse.json(
      { error: "MFA session expired. Please sign in with your password again." },
      { status: 401 }
    );
  }

  const ip = getClientIp(req);
  const ipLimit = checkRateLimit(`mfa-verify-ip:${ip}`, 15, 60_000 * 10);
  const userLimit = checkRateLimit(`mfa-verify-user:${pending.userId}`, 6, 60_000 * 10);
  if (!ipLimit.allowed || !userLimit.allowed) {
    return NextResponse.json(
      { error: "Too many MFA attempts. Please wait 10 minutes and sign in again." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid code" }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT mfa_enabled, mfa_secret_enc, mfa_backup_hashes
      FROM public.users
      WHERE id = ${pending.userId}
      LIMIT 1
    `;
    const row = rows[0] as Record<string, unknown> | undefined;
    if (!row || !row.mfa_enabled || !row.mfa_secret_enc) {
      return NextResponse.json({ error: "MFA is not active on this account." }, { status: 400 });
    }

    const secret = decryptSecret(String(row.mfa_secret_enc));
    if (!secret) {
      return NextResponse.json({ error: "Could not read MFA configuration." }, { status: 500 });
    }

    const code = parsed.data.code.trim();
    let verified = verifyTotpCode(secret, code);
    let usedBackup = false;

    if (!verified) {
      const hashes = Array.isArray(row.mfa_backup_hashes)
        ? (row.mfa_backup_hashes as string[])
        : [];
      const matchIdx = matchBackupCodeIndex(code, hashes);
      if (matchIdx !== -1) {
        verified = true;
        usedBackup = true;
        const remaining = hashes.filter((_, i) => i !== matchIdx);
        await sql`
          UPDATE public.users
          SET mfa_backup_hashes = ${JSON.stringify(remaining)}::jsonb
          WHERE id = ${pending.userId}
        `;
      }
    }

    if (!verified) {
      return NextResponse.json({ error: "Invalid authenticator or backup code." }, { status: 401 });
    }

    const fullToken = encodeSession({
      userId: pending.userId,
      phone: pending.phone,
      email: pending.email,
      name: pending.name,
      role: pending.role,
    });

    const isHttps =
      process.env.NODE_ENV === "production" ||
      req.headers.get("x-forwarded-proto") === "https";

    const res = NextResponse.json({ ok: true, usedBackup });
    res.cookies.set(getSessionCookieName(), fullToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: getSessionMaxAgeSec(),
    });
    res.cookies.set(getMfaCookieName(), "", {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 0,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "MFA verification failed" }, { status: 500 });
  }
}
