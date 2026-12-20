import crypto from "crypto";
import fs from "fs";
import path from "path";
import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { isBlobConfigured } from "@/lib/neon";
import { checkRateLimit, checkSameOrigin, detectImageType } from "@/lib/security";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_BYTES = 2 * 1024 * 1024; // 2MB hard cap

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const limit = checkRateLimit(`upload:${session.userId}`, 30, 60_000 * 10);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Upload limit reached. Please wait a few minutes." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image uploaded" }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Image must be between 1 byte and 2MB" }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    // Inspect real binary magic bytes — never trust client Content-Type
    const detected = detectImageType(buf);
    if (!detected) {
      return NextResponse.json(
        { error: "Unsupported or corrupted image file. Only valid WebP, PNG, or JPEG allowed." },
        { status: 400 }
      );
    }

    const filename = `${crypto.randomBytes(12).toString("hex")}.${detected.ext}`;

    // Production: store in Vercel Blob (set BLOB_READ_WRITE_TOKEN via Vercel Storage tab)
    if (isBlobConfigured()) {
      const blob = await put(`profiles/${session.userId}/${filename}`, buf, {
        access: "public",
        contentType: detected.mime,
        addRandomSuffix: false,
      });
      return NextResponse.json(
        { ok: true, url: blob.url },
        { headers: { "X-Content-Type-Options": "nosniff" } }
      );
    }

    // Fail clearly on Vercel if Blob hasn't been attached yet
    if (process.env.VERCEL === "1") {
      return NextResponse.json(
        {
          error:
            "Vercel Blob is not connected yet. Add a Blob Store in Vercel -> Storage to enable persistent image uploads.",
        },
        { status: 503 }
      );
    }

    // Local dev fallback
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    const dest = path.resolve(UPLOAD_DIR, filename);
    if (!dest.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
      return NextResponse.json({ error: "Invalid destination" }, { status: 400 });
    }
    fs.writeFileSync(dest, buf);

    return NextResponse.json(
      { ok: true, url: `/uploads/${filename}` },
      { headers: { "X-Content-Type-Options": "nosniff" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
