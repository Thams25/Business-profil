import crypto from "crypto";
import { SITE_CONFIG } from "@/config/site";

export function isEmailConfigured(): boolean {
  return Boolean((process.env.RESEND_API_KEY || "").trim());
}

export function generateVerificationToken(): { raw: string; hash: string; expiresAt: Date } {
  const raw = crypto.randomBytes(32).toString("base64url");
  const hash = hashVerificationToken(raw);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours
  return { raw, hash, expiresAt };
}

export function hashVerificationToken(raw: string): string {
  return crypto.createHash("sha256").update(raw.trim()).digest("hex");
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendAccountVerificationEmail(params: {
  to: string;
  name: string;
  verifyUrl: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  const from = (process.env.EMAIL_FROM || `${SITE_CONFIG.name} <onboarding@resend.dev>`).trim();

  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY is not configured yet" };
  }

  const safeName = escapeHtml(params.name || "there");
  const safeUrl = escapeHtml(params.verifyUrl);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: `Confirm your ${SITE_CONFIG.name} account`,
        text: `Hi ${params.name},\n\nWelcome to ${SITE_CONFIG.name}! Please confirm your email address using the link below (valid for 24 hours):\n\n${params.verifyUrl}\n\nIf you did not create this account, you can safely ignore this email.`,
        html: `
          <div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0f172a;">
            <div style="display:inline-block;background:#047857;color:#fff;font-weight:800;padding:8px 12px;border-radius:10px;font-size:14px;">LV</div>
            <h2 style="margin:18px 0 8px;font-size:20px;">Welcome to ${escapeHtml(SITE_CONFIG.name)}, ${safeName}!</h2>
            <p style="font-size:14px;line-height:1.6;color:#475569;">Please confirm your email address to verify your owner account and unlock extra security features.</p>
            <p style="margin:24px 0;">
              <a href="${safeUrl}" style="background:#047857;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:700;font-size:14px;display:inline-block;">Confirm Email Address</a>
            </p>
            <p style="font-size:12px;color:#64748b;">Or copy this link: ${safeUrl}</p>
            <p style="font-size:12px;color:#94a3b8;margin-top:24px;">Link expires in 24 hours. If you didn't sign up, ignore this email.</p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      return { sent: false, reason: "Email delivery rejected by provider" };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: "Could not reach email provider" };
  }
}
