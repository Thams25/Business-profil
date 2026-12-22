"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { SITE_CONFIG } from "@/config/site";
import { cn, safeRedirectPath } from "@/lib/utils";

type AuthMode = "loading" | "neon" | "local_otp" | "unconfigured";
type EmailTab = "signin" | "signup";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = safeRedirectPath(searchParams.get("next"), "/dashboard");

  const [mode, setMode] = useState<AuthMode>("loading");
  const [emailTab, setEmailTab] = useState<EmailTab>("signin");

  // Built-in Neon Email/Password state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [mfaStep, setMfaStep] = useState(false);
  const [mfaCode, setMfaCode] = useState("");

  // Local dev OTP state
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [devHint, setDevHint] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          router.replace(nextUrl);
          return;
        }
        setMode(data.mode || "unconfigured");
      })
      .catch(() => setMode("unconfigured"));
  }, [router, nextUrl]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint =
        emailTab === "signup" ? "/api/auth/email/signup" : "/api/auth/email/login";
      const payload =
        emailTab === "signup"
          ? { email, password, name: fullName }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");
      if (data.mfaRequired) {
        setMfaStep(true);
        setMfaCode("");
        return;
      }
      router.push(nextUrl);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/mfa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid authenticator code");
      router.push(nextUrl);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send OTP");
      setDevHint(data.devHint || "");
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code: otp, name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP");
      router.push(nextUrl);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to {SITE_CONFIG.name}
      </Link>

      <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-700 text-sm font-extrabold text-white shadow-sm">
        LV
      </div>

      {mode === "loading" && (
        <div className="py-10 text-center text-sm text-slate-500">Loading sign-in…</div>
      )}

      {mode === "neon" && mfaStep && (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            Two-Factor Verification
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter the 6-digit code from your authenticator app (or a one-time backup code).
          </p>
          <form onSubmit={handleMfaVerify} className="mt-5 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Authenticator / Backup Code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  required
                  autoFocus
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456 or XXXX-XXXX"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm font-bold tracking-widest outline-none transition focus:border-emerald-600 focus:bg-white"
                />
              </div>
            </div>
            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
            >
              {loading ? "Verifying…" : "Verify & Sign In"}
              <ShieldCheck className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMfaStep(false);
                setMfaCode("");
                setError("");
              }}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Back to password
            </button>
          </form>
        </>
      )}

      {mode === "neon" && !mfaStep && (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {emailTab === "signup" ? "Create owner account" : "Sign in to your dashboard"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your mini-website, QR standees, and customer leads.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
            {(
              [
                { id: "signin", label: "Sign In" },
                { id: "signup", label: "Create Account" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setEmailTab(tab.id);
                  setError("");
                }}
                className={cn(
                  "rounded-lg py-1.5 transition",
                  emailTab === tab.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleEmailAuth} className="mt-5 space-y-3.5">
            {emailTab === "signup" && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Your name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Dr. Menon"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:bg-white"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-emerald-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={emailTab === "signup" ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={emailTab === "signup" ? "Min 8 characters" : "Your password"}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-emerald-600 focus:bg-white"
                />
              </div>
            </div>

            {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {emailTab === "signup" ? (
                <>
                  {loading ? "Creating…" : "Create Account"}
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  {loading ? "Signing in…" : "Sign In"}
                  <ShieldCheck className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-slate-500">
            Secured with scrypt password hashing &amp; signed HttpOnly cookies.
          </p>
        </>
      )}

      {mode === "local_otp" && (
        <>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
            {step === "phone" ? "Sign in with mobile OTP" : "Enter verification code"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {step === "phone"
              ? "Local dev mode — sign in to manage demo profiles."
              : `Code sent to ${phone}.`}
          </p>

          {step === "phone" ? (
            <form onSubmit={handleSendOtp} className="mt-6 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mobile Number (WhatsApp)
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98470 00000"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm font-medium outline-none transition focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Your name (optional)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Dr. Menon"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:bg-white"
                />
              </div>
              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {loading ? "Sending…" : "Get OTP Code"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  6-digit OTP
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="6-digit code"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm font-bold tracking-[0.25em] outline-none transition focus:border-emerald-600 focus:bg-white"
                  />
                </div>
              </div>
              {devHint && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Local dev OTP (single-use, expires in 5 min): <strong>{devHint}</strong>.
                  Disabled automatically in production.
                </p>
              )}
              {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
              >
                {loading ? "Verifying…" : "Verify & Continue"}
                <ShieldCheck className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setStep("phone")}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Change mobile number
              </button>
            </form>
          )}
        </>
      )}

      {mode === "unconfigured" && (
        <div className="mt-4 space-y-3">
          <h1 className="text-xl font-extrabold text-slate-900">
            Connect Vercel Neon to sign in
          </h1>
          <p className="text-xs leading-relaxed text-slate-600">
            In Vercel, open <strong>Storage → Create Database → Neon Postgres</strong> and{" "}
            <strong>Blob Store</strong>, then run <code>db/schema.sql</code> in the Neon SQL
            Editor and redeploy:
          </p>
          <ul className="space-y-1 rounded-xl bg-slate-50 p-3 text-[11px] font-mono text-slate-700">
            <li>DATABASE_URL (or POSTGRES_URL)</li>
            <li>BLOB_READ_WRITE_TOKEN</li>
            <li>SESSION_SECRET</li>
          </ul>
          <p className="text-xs text-slate-500">
            Meanwhile, all 3 public demo profiles remain live on the home page.
          </p>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <Suspense fallback={<div className="text-sm text-slate-500">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
