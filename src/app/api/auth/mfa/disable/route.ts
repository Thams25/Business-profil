import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession, verifyPassword } from "@/lib/auth";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { checkRateLimit, checkSameOrigin } from "@/lib/security";

const schema = z.object({
  password: z.string().min(6, "Enter your current password to disable 2FA").max(128),
});

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "MFA requires Neon Postgres database." }, { status: 503 });
  }

  const limit = checkRateLimit(`mfa-disable:${session.userId}`, 6, 60_000 * 10);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please wait." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Password required" }, { status: 400 });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT password_hash FROM public.users WHERE id = ${session.userId} LIMIT 1
    `;
    const hash = rows[0] ? String((rows[0] as Record<string, unknown>).password_hash || "") : "";
    if (!hash || !verifyPassword(parsed.data.password, hash)) {
      return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
    }

    await sql`
      UPDATE public.users
      SET mfa_enabled = false,
          mfa_secret_enc = null,
          mfa_backup_hashes = '[]'::jsonb
      WHERE id = ${session.userId}
    `;

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not disable MFA" }, { status: 500 });
  }
}
