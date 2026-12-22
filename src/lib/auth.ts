import crypto from "crypto";
import { cookies } from "next/headers";
import { isNeonConfigured } from "@/lib/neon";

const SESSION_COOKIE = "lv_session";
const MFA_PENDING_COOKIE = "lv_mfa_pending";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const MFA_PENDING_TTL_MS = 1000 * 60 * 5; // 5 minutes
const OTP_TTL_MS = 1000 * 60 * 5; // 5 minutes
const OTP_MAX_ATTEMPTS = 5;

export interface SessionPayload {
  userId: string;
  phone: string;
  email?: string;
  name: string;
  role: "owner" | "admin";
  exp: number;
  purpose?: "session" | "mfa";
}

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
  cachedSecret = crypto.randomBytes(32).toString("hex");
  return cachedSecret;
}

/**
 * Hashes a password with a per-user 16-byte random salt using Node's built-in scrypt.
 * Format: "<saltHex>:<hashHex>"
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

/**
 * Constant-time scrypt password verification.
 */
export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const candidate = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (candidate.length !== expected.length) return false;
    return crypto.timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

export function isDevOtpEnabled(): boolean {
  return (
    !isNeonConfigured() &&
    process.env.NODE_ENV !== "production" &&
    process.env.ENABLE_DEV_OTP !== "false"
  );
}

export function getAuthMode(): "neon" | "local_otp" | "unconfigured" {
  if (isNeonConfigured()) return "neon";
  if (isDevOtpEnabled()) return "local_otp";
  return "unconfigured";
}

export function isConfiguredAdminPhone(phone: string): boolean {
  const raw = process.env.ADMIN_PHONES || "";
  if (!raw.trim() || !phone.trim()) return false;
  return raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .includes(phone.trim());
}

export function isConfiguredAdminEmail(email: string): boolean {
  const raw = process.env.ADMIN_EMAILS || "";
  if (!raw.trim() || !email.trim()) return false;
  const normalized = email.trim().toLowerCase();
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}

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
    const code = crypto.randomInt(100000, 1000000).toString();
    otpStore.set(phone, {
      hash: hashOtp(code, salt),
      salt,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });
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

export function encodeSession(payload: Omit<SessionPayload, "exp" | "purpose">): string {
  const full: SessionPayload = {
    ...payload,
    purpose: "session",
    exp: Date.now() + SESSION_TTL_MS,
  };
  const b64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  return `${b64}.${sign(b64)}`;
}

export function encodeMfaPendingCookie(
  payload: Omit<SessionPayload, "exp" | "purpose">
): string {
  const full: SessionPayload = {
    ...payload,
    purpose: "mfa",
    exp: Date.now() + MFA_PENDING_TTL_MS,
  };
  const b64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  return `${b64}.${sign(b64)}`;
}

function decodeSignedToken(
  token: string | undefined,
  expectedPurpose: "session" | "mfa"
): SessionPayload | null {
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
    const purpose = parsed.purpose || "session";
    if (purpose !== expectedPurpose) return null;
    return parsed as SessionPayload;
  } catch {
    return null;
  }
}

export function decodeSession(token: string | undefined): SessionPayload | null {
  return decodeSignedToken(token, "session");
}

export async function getMfaPendingSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return decodeSignedToken(store.get(MFA_PENDING_COOKIE)?.value, "mfa");
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}

export function getSessionCookieName() {
  return SESSION_COOKIE;
}

export function getMfaCookieName() {
  return MFA_PENDING_COOKIE;
}

export function getSessionMaxAgeSec() {
  return Math.floor(SESSION_TTL_MS / 1000);
}
