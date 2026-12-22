"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { BusinessProfile } from "@/types/profile";

interface SettingsClientProps {
  business: BusinessProfile;
  userPhone: string;
}

interface SecurityStatus {
  schemaReady: boolean;
  emailConfigured: boolean;
  emailVerified: boolean;
  mfaEnabled: boolean;
  backupCodesRemaining: number;
}

export function SettingsClient({ business, userPhone }: SettingsClientProps) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Account Security (Email verification + TOTP 2FA/MFA)
  const [secStatus, setSecStatus] = useState<SecurityStatus | null>(null);
  const [secMsg, setSecMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; qrDataUrl: string } | null>(null);
  const [mfaVerifyCode, setMfaVerifyCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState("");
  const [secBusy, setSecBusy] = useState(false);

  const loadStatus = () => {
    fetch("/api/auth/mfa/status")
      .then((r) => r.json())
      .then((d) => setSecStatus(d))
      .catch(() => {});
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleResendVerify = async () => {
    setSecBusy(true);
    setSecMsg(null);
    try {
      const res = await fetch("/api/auth/email/resend-verification", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send email");
      setSecMsg({ type: "ok", text: "Verification email sent! Check your inbox." });
    } catch (err) {
      setSecMsg({ type: "err", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setSecBusy(false);
    }
  };

  const handleStartMfa = async () => {
    setSecBusy(true);
    setSecMsg(null);
    setBackupCodes(null);
    try {
      const res = await fetch("/api/auth/mfa/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start 2FA setup");
      setMfaSetup({ secret: data.secret, qrDataUrl: data.qrDataUrl });
    } catch (err) {
      setSecMsg({ type: "err", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setSecBusy(false);
    }
  };

  const handleEnableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecBusy(true);
    setSecMsg(null);
    try {
      const res = await fetch("/api/auth/mfa/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaVerifyCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid code");
      setBackupCodes(data.backupCodes || []);
      setMfaSetup(null);
      setMfaVerifyCode("");
      setSecMsg({ type: "ok", text: "2FA enabled! Save your backup codes below." });
      loadStatus();
    } catch (err) {
      setSecMsg({ type: "err", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setSecBusy(false);
    }
  };

  const handleDisableMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecBusy(true);
    setSecMsg(null);
    try {
      const res = await fetch("/api/auth/mfa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: disablePassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not disable 2FA");
      setDisablePassword("");
      setBackupCodes(null);
      setSecMsg({ type: "ok", text: "Two-Factor Authentication disabled." });
      loadStatus();
    } catch (err) {
      setSecMsg({ type: "err", text: err instanceof Error ? err.message : "Failed" });
    } finally {
      setSecBusy(false);
    }
  };

  const handleDelete = async () => {
    if (confirmDelete.trim().toLowerCase() !== business.slug.toLowerCase()) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/businesses/${business.id}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-6 sm:py-7">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Settings &amp; Data Controls</h1>
        <p className="text-xs text-slate-500">
          Signed in as <strong>{userPhone}</strong> · Managing <strong>{business.nameEn}</strong>
        </p>
      </div>

      {/* Account Security: Email Verification & TOTP 2FA */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-emerald-700" />
          <h2 className="text-base font-bold text-slate-900">
            Account Security (Email Confirmation &amp; 2FA / MFA)
          </h2>
        </div>

        {secMsg && (
          <p
            className={`rounded-xl px-3 py-2 text-xs font-semibold ${
              secMsg.type === "ok"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-rose-50 text-rose-700"
            }`}
          >
            {secMsg.text}
          </p>
        )}

        {/* Email Confirmation Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 p-3.5">
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 text-slate-500" />
            <div>
              <p className="text-xs font-bold text-slate-800">Email Verification</p>
              <p className="text-[11px] text-slate-500">
                {secStatus?.emailVerified
                  ? "Your email address is verified."
                  : secStatus?.emailConfigured
                  ? "Please verify your email to protect your account."
                  : "Set RESEND_API_KEY in Vercel to send confirmation emails."}
              </p>
            </div>
          </div>
          {secStatus?.emailVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verified
            </span>
          ) : (
            <button
              type="button"
              disabled={secBusy || !secStatus?.emailConfigured}
              onClick={handleResendVerify}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              Send Verification Email
            </button>
          )}
        </div>

        {/* TOTP MFA Row */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {secStatus?.mfaEnabled ? (
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-amber-500" />
              )}
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Two-Factor Authentication (Google / Microsoft Authenticator)
                </p>
                <p className="text-[11px] text-slate-500">
                  {secStatus?.mfaEnabled
                    ? `Enabled · ${secStatus.backupCodesRemaining} unused backup codes remaining.`
                    : "Add an extra 6-digit code check when signing in."}
                </p>
              </div>
            </div>
            {!secStatus?.mfaEnabled && !mfaSetup && (
              <button
                type="button"
                disabled={secBusy || !secStatus?.schemaReady}
                onClick={handleStartMfa}
                className="rounded-xl bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                Enable 2FA
              </button>
            )}
          </div>

          {secStatus && !secStatus.schemaReady && (
            <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800">
              To activate Email Verification &amp; 2FA in Neon, run the 6 additive{" "}
              <code>ALTER TABLE public.users</code> lines from <code>db/schema.sql</code> in
              Vercel → Storage → Neon → Query Editor.
            </p>
          )}

          {mfaSetup && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold text-slate-800">
                1. Scan this QR code in Google Authenticator, Authy, or Microsoft Authenticator:
              </p>
              <div className="flex flex-col items-center gap-3 sm:flex-row">
                <img
                  src={mfaSetup.qrDataUrl}
                  alt="2FA Setup QR"
                  className="h-36 w-36 rounded-xl border border-slate-200 p-1"
                />
                <div className="space-y-1 text-xs text-slate-600">
                  <p>Or enter this setup key manually:</p>
                  <code className="block break-all rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] font-bold text-slate-900">
                    {mfaSetup.secret}
                  </code>
                </div>
              </div>
              <form onSubmit={handleEnableMfa} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={mfaVerifyCode}
                  onChange={(e) => setMfaVerifyCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold tracking-widest outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  disabled={secBusy}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Verify &amp; Activate
                </button>
              </form>
            </div>
          )}

          {backupCodes && backupCodes.length > 0 && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-bold text-amber-900">
                Save these one-time backup recovery codes now (shown once):
              </p>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-xs font-bold text-slate-900 sm:grid-cols-4">
                {backupCodes.map((c) => (
                  <span key={c} className="rounded-lg bg-white px-2 py-1 text-center shadow-sm">
                    {c}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(backupCodes.join("\n")).catch(() => {})}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-sm hover:bg-slate-50"
              >
                <Copy className="h-3 w-3" />
                Copy All Codes
              </button>
            </div>
          )}

          {secStatus?.mfaEnabled && (
            <form onSubmit={handleDisableMfa} className="flex flex-col gap-2 pt-1 sm:flex-row">
              <input
                type="password"
                required
                value={disablePassword}
                onChange={(e) => setDisablePassword(e.target.value)}
                placeholder="Current password to disable 2FA"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                disabled={secBusy}
                className="rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
              >
                Disable 2FA
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Data Export */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <h2 className="text-base font-bold text-slate-900">Export Your Data</h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Download a complete backup of your business profile, services, portfolio, analytics,
          and customer enquiries anytime.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <a
            href={`/api/businesses/${business.id}/export?format=json`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <Download className="h-4 w-4" />
            Download Full JSON
          </a>
          <a
            href={`/api/businesses/${business.id}/export?format=csv`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Download Leads CSV
          </a>
        </div>
        <div className="mt-3 flex gap-4 text-[11px] font-semibold text-slate-500">
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:underline">
            Terms of Use
          </Link>
        </div>
      </section>

      {/* Sign out */}
      <section className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Session</h2>
          <p className="text-xs text-slate-500">Sign out of this device.</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </section>

      {/* Danger Zone */}
      <section className="rounded-3xl border border-rose-200 bg-rose-50/60 p-5">
        <div className="flex items-center gap-2 text-rose-800">
          <Trash2 className="h-5 w-5" />
          <h2 className="text-base font-bold">Delete Profile &amp; Data</h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-rose-700">
          Permanently removes this business profile, its QR code link, services, portfolio,
          and all saved enquiries. Type <code>{business.slug}</code> to confirm.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={confirmDelete}
            onChange={(e) => setConfirmDelete(e.target.value)}
            placeholder={business.slug}
            className="flex-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500"
          />
          <button
            type="button"
            disabled={
              deleting || confirmDelete.trim().toLowerCase() !== business.slug.toLowerCase()
            }
            onClick={handleDelete}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-40"
          >
            {deleting ? "Deleting…" : "Delete Permanently"}
          </button>
        </div>
      </section>
    </div>
  );
}
