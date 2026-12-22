import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import {
  generateVerificationToken,
  isEmailConfigured,
  sendAccountVerificationEmail,
} from "@/lib/email";
import { getSql, isNeonConfigured } from "@/lib/neon";
import { getRequestBaseUrl } from "@/lib/request-url";
import { checkRateLimit, checkSameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const session = await getServerSession();
  if (!session || !session.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isNeonConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }
  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Email delivery is not configured yet (set RESEND_API_KEY in Vercel)." },
      { status: 503 }
    );
  }

  const limit = checkRateLimit(`verify-resend:${session.userId}`, 3, 60_000 * 15);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Please wait 15 minutes before requesting another verification email." },
      { status: 429 }
    );
  }

  try {
    const sql = getSql();
    const { raw, hash, expiresAt } = generateVerificationToken();
    await sql`
      UPDATE public.users
      SET email_verify_token_hash = ${hash},
          email_verify_expires_at = ${expiresAt.toISOString()}
      WHERE id = ${session.userId}
    `;

    const baseUrl = await getRequestBaseUrl();
    const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(raw)}`;
    const sent = await sendAccountVerificationEmail({
      to: session.email,
      name: session.name,
      verifyUrl,
    });
    if (!sent.sent) {
      return NextResponse.json({ error: sent.reason || "Could not send email" }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Could not send verification email. Ensure db/schema.sql upgrade columns are added." },
      { status: 500 }
    );
  }
}
