import crypto from "crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE = "lv_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days (reduced from 30 for tighter hygiene)
const OTP_TTL_MS = 1000 * 60 * 5; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;

export interface SessionPayload {
  userId: string;
  phone: string;
  name: string;
  role: "owner" | "admin";
  exp: number;
}

/**
 * Never fall back to a hardcoded string in production.
 * - Production: MUST set SESSION_SECRET (>= 32 chars) in environment.
 * - Development: uses process.env.SESSION_SECRET or a process-local CSPRNG secret.
 */
let cachedSecret: string | null = null;
function getSessionSecret(): string {
  if (cachedSecret) return cachedSecret;
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    cachedSecret = envSecret;
    return cachedSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET env var must be set (minimum 32 random characters) in production."
    );
  }
  // Ephemeral random dev secret — invalidates across restarts, never hardcoded
  cachedSecret = crypto.randomBytes(32).toString("hex");
  return cachedSecret;
}

export function isDevOtpEnabled(): boolean {
  // Strictly disabled in production — zero hardcoded backdoors in live deployments!
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEV_OTP !== "false"
  );
}

/**
 * Explicit env-configured admin phone allowlist (comma-separated E.164 digits, e.g. "+919847123456").
 * In production, admin privileges are ONLY granted if the verified phone is in ADMIN_PHONES.
 */
export function isConfiguredAdminPhone(phone: string): boolean {
  const raw = process.env.ADMIN_PHONES || "";
  if (!raw.trim()) return false;
  const allowed = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return allowed.includes(phone.trim());
}

/**
 * Pluggable OTP provider interface so SMS/WhatsApp OTP (MSG91 / Supabase Phone Auth / Twilio)
 * can be dropped in once Indian TRAI DLT templates are approved.
 */
export interface OtpProvider {
  sendOtp(phone: string): Promise<{ sent: boolean; devHint?: string }>;
  verifyOtp(phone: string, code: string): Promise<{ valid: boolean; reason?: string }>;
}

interface StoredOtp {
  hash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
}

const otpStore = new Map<string, StoredOtp>();

function hashOtp(code: string, salt: string): string {
  return crypto.scryptSync(code.trim(), salt, 32).toString("hex");
}

class LocalCsprngOtpProvider implements OtpProvider {
  async sendOtp(phone: string): Promise<{ sent: boolean; devHint?: string }> {
    const salt = crypto.randomBytes(16).toString("hex");
    // Generate a true CSPRNG 6-digit OTP (no hardcoded "123456" backdoor!)
    const code = crypto.randomInt(100000, 1000000).toString();
    otpStore.set(phone, {
      hash: hashOtp(code, salt),
      salt,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });
    // In local dev ONLY, return hint so founder can test without paying SMS fees
    return { sent: true, devHint: code };
  }

  async verifyOtp(phone: string, code: string): Promise<{ valid: boolean; reason?: string }> {
    const entry = otpStore.get(phone);
    if (!entry) {
      return { valid: false, reason: "No active code found. Please request a new OTP." };
    }
    if (Date.now() > entry.expiresAt) {
      otpStore.delete(phone);
      return { valid: false, reason: "OTP expired. Please request a new code." };
    }
    if (entry.attempts >= OTP_MAX_ATTEMPTS) {
      otpStore.delete(phone);
      return { valid: false, reason: "Too many failed attempts. Please request a new OTP." };
    }
    entry.attempts += 1;

    const candidateHash = Buffer.from(hashOtp(code, entry.salt), "hex");
    const expectedHash = Buffer.from(entry.hash, "hex");
    if (
      candidateHash.length !== expectedHash.length ||
      !crypto.timingSafeEqual(candidateHash, expectedHash)
    ) {
      return { valid: false, reason: "Invalid OTP code." };
    }

    // Single-use: consume OTP immediately after successful verification
    otpStore.delete(phone);
    return { valid: true };
  }
}

class UnconfiguredProdOtpProvider implements OtpProvider {
  async sendOtp(): Promise<{ sent: boolean }> {
    throw new Error("SMS/WhatsApp OTP provider is not configured in production yet.");
  }
  async verifyOtp(): Promise<{ valid: boolean; reason?: string }> {
    return { valid: false, reason: "OTP provider not configured." };
  }
}

export function getOtpProvider(): OtpProvider {
  if (isDevOtpEnabled()) return new LocalCsprngOtpProvider();
  return new UnconfiguredProdOtpProvider();
}

function sign(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function encodeSession(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const b64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  return `${b64}.${sign(b64)}`;
}

export function decodeSession(token: string | undefined): SessionPayload | null {
  if (!token || token.length > 2048) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  if (!b64 || !sig) return null;

  let expected: string;
  try {
    expected = sign(b64);
  } catch {
    return null;
  }

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  // Check byte lengths FIRST so timingSafeEqual never throws RangeError
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(b64, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;
    if (
      typeof parsed.userId !== "string" ||
      typeof parsed.phone !== "string" ||
      (parsed.role !== "owner" && parsed.role !== "admin") ||
      typeof parsed.exp !== "number" ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}

export function getSessionCookieName() {
  return SESSION_COOKIE;
}

export function getSessionMaxAgeSec() {
  return Math.floor(SESSION_TTL_MS / 1000);
}
