import { NextResponse } from "next/server";
import { generateQrDataUrl, generateQrSvg } from "@/lib/qr";
import { checkRateLimit, getClientIp } from "@/lib/security";

function isAllowedQrPayload(data: string): boolean {
  const trimmed = data.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (trimmed.startsWith("upi://pay?")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`qr:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many QR requests" },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(req.url);
  const data = searchParams.get("data") || "";
  const format = searchParams.get("format") || "svg";
  const color = searchParams.get("color") || "#0f172a";

  if (!isAllowedQrPayload(data)) {
    return NextResponse.json(
      { error: "Invalid QR payload. Only http(s) URLs and upi://pay URIs are supported." },
      { status: 400 }
    );
  }

  const safeColor = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#0f172a";

  try {
    if (format === "png") {
      const dataUrl = await generateQrDataUrl(data, safeColor);
      const base64 = dataUrl.split(",")[1];
      const buf = Buffer.from(base64, "base64");
      return new NextResponse(buf, {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "public, max-age=3600",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const svg = await generateQrSvg(data, safeColor);
    return new NextResponse(svg, {
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate QR code" }, { status: 500 });
  }
}
