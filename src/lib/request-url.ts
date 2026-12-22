import { headers } from "next/headers";

/**
 * Resolves the canonical public origin for links and dynamic QR codes.
 * Priority:
 *  1. NEXT_PUBLIC_SITE_URL (if explicitly configured to a non-localhost URL)
 *  2. Incoming request's x-forwarded-proto + x-forwarded-host / host
 *  3. VERCEL_PROJECT_PRODUCTION_URL / VERCEL_URL
 *  4. http://localhost:3000 (local dev fallback)
 */
export async function getRequestBaseUrl(): Promise<string> {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/$/, "");
  if (configured && !configured.includes("localhost")) {
    return configured;
  }

  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") || h.get("host");
    if (host) {
      const proto =
        h.get("x-forwarded-proto") ||
        (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch {
    // Fallback below
  }

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || "";
  if (vercelHost) {
    return `https://${vercelHost.replace(/\/$/, "")}`;
  }

  return configured || "http://localhost:3000";
}
