import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { isEmailConfigured } from "@/lib/email";
import { getSql, isNeonConfigured } from "@/lib/neon";

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isNeonConfigured()) {
    return NextResponse.json({
      schemaReady: false,
      emailConfigured: isEmailConfigured(),
      emailVerified: true,
      mfaEnabled: false,
      backupCodesRemaining: 0,
    });
  }

  try {
    const sql = getSql();
    const rows = await sql`
      SELECT email_verified, mfa_enabled, mfa_backup_hashes
      FROM public.users
      WHERE id = ${session.userId}
      LIMIT 1
    `;
    const row = rows[0] as Record<string, unknown> | undefined;
    const hashes = Array.isArray(row?.mfa_backup_hashes)
      ? (row.mfa_backup_hashes as string[])
      : [];

    return NextResponse.json({
      schemaReady: true,
      emailConfigured: isEmailConfigured(),
      emailVerified: Boolean(row?.email_verified),
      mfaEnabled: Boolean(row?.mfa_enabled),
      backupCodesRemaining: hashes.length,
    });
  } catch {
    return NextResponse.json({
      schemaReady: false,
      emailConfigured: isEmailConfigured(),
      emailVerified: false,
      mfaEnabled: false,
      backupCodesRemaining: 0,
    });
  }
}
