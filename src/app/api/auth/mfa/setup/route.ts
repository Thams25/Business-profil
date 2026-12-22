import { NextResponse } from "next/server";
import { SITE_CONFIG } from "@/config/site";
import { getServerSession } from "@/lib/auth";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { generateQrDataUrl } from "@/lib/qr";
import { checkRateLimit, checkSameOrigin } from "@/lib/security";
import { buildOtpAuthUri, encryptSecret, generateTotpSecret } from "@/lib/totp";

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "MFA requires Neon Postgres database." }, { status: 503 });
  }

  const limit = checkRateLimit(`mfa-setup:${session.userId}`, 6, 60_000 * 10);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a few minutes." }, { status: 429 });
  }

  try {
    const sql = getSql();
    const secret = generateTotpSecret();
    const enc = encryptSecret(secret);

    // Store pending secret with mfa_enabled still false until user proves code works
    await sql`
      UPDATE public.users
      SET mfa_secret_enc = ${enc}, mfa_enabled = false
      WHERE id = ${session.userId}
    `;

    const accountLabel = session.email || session.phone || session.userId;
    const otpauthUri = buildOtpAuthUri(secret, accountLabel, SITE_CONFIG.name);
    const qrDataUrl = await generateQrDataUrl(otpauthUri, "#0f172a");

    return NextResponse.json({
      ok: true,
      secret,
      qrDataUrl,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "MFA columns are missing in Neon DB. Run the ALTER TABLE statements from db/schema.sql first.",
      },
      { status: 500 }
    );
  }
}
