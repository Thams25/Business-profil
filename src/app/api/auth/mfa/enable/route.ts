import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { checkRateLimit, checkSameOrigin } from "@/lib/security";
import { decryptSecret, generateBackupCodes, verifyTotpCode } from "@/lib/totp";

const schema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code from your authenticator app"),
});

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "MFA requires Neon Postgres database." }, { status: 503 });
  }

  const limit = checkRateLimit(`mfa-enable:${session.userId}`, 8, 60_000 * 10);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please wait." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid code" }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT mfa_secret_enc FROM public.users WHERE id = ${session.userId} LIMIT 1
    `;
    const enc = rows[0] ? String((rows[0] as Record<string, unknown>).mfa_secret_enc || "") : "";
    const secret = enc ? decryptSecret(enc) : null;
    if (!secret) {
      return NextResponse.json({ error: "Please start MFA setup again." }, { status: 400 });
    }

    if (!verifyTotpCode(secret, parsed.data.code)) {
      return NextResponse.json({ error: "Code did not match. Check your phone clock and try again." }, { status: 400 });
    }

    const backup = generateBackupCodes(8);
    await sql`
      UPDATE public.users
      SET mfa_enabled = true,
          mfa_backup_hashes = ${JSON.stringify(backup.hashes)}::jsonb
      WHERE id = ${session.userId}
    `;

    return NextResponse.json({
      ok: true,
      backupCodes: backup.plain,
    });
  } catch {
    return NextResponse.json({ error: "Could not enable MFA" }, { status: 500 });
  }
}
