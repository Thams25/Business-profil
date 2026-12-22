import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { hashVerificationToken } from "@/lib/email";
import { getSql, isNeonConfigured } from "@/lib/neon";

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage(context: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await context.searchParams;
  let verified = false;
  let errorMsg = "This verification link is invalid or has expired.";

  if (token && token.length >= 20 && isNeonConfigured()) {
    try {
      const sql = getSql();
      const hash = hashVerificationToken(token);
      const rows = await sql`
        UPDATE public.users
        SET email_verified = true,
            email_verify_token_hash = null,
            email_verify_expires_at = null
        WHERE email_verify_token_hash = ${hash}
          AND email_verify_expires_at > now()
        RETURNING id
      `;
      if (rows.length > 0) {
        verified = true;
      }
    } catch {
      errorMsg = "Could not verify email right now. Please try again later.";
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-soft">
        {verified ? (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              Email Verified!
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Your {SITE_CONFIG.name} owner account email is now confirmed. Sign in to
              manage your profile or enable 2FA Authenticator protection.
            </p>
          </>
        ) : (
          <>
            <AlertCircle className="mx-auto h-12 w-12 text-rose-500" />
            <h1 className="mt-4 text-xl font-extrabold text-slate-900">
              Verification Failed
            </h1>
            <p className="mt-2 text-sm text-slate-600">{errorMsg}</p>
          </>
        )}
        <Link
          href="/dashboard/settings"
          className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-800"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
