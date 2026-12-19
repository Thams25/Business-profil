import crypto from "crypto";
import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { checkRateLimit, checkSameOrigin, detectImageType } from "@/lib/security";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_BYTES = 2 * 1024 * 1024; // 2MB hard cap (client compresses to <150KB WebP)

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
    // Inspect true binary magic bytes — never trust client-supplied Content-Type!
    const detected = detectImageType(buf);
    if (!detected) {
      return NextResponse.json(
        { error: "Unsupported or corrupted image file. Only valid WebP, PNG, or JPEG allowed." },
        { status: 400 }
      );
    }

    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }

    const filename = `${crypto.randomBytes(12).toString("hex")}.${detected.ext}`;
    const dest = path.resolve(UPLOAD_DIR, filename);
    if (!dest.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
      return NextResponse.json({ error: "Invalid destination" }, { status: 400 });
    }
    fs.writeFileSync(dest, buf);

    return NextResponse.json(
      { ok: true, url: `/uploads/${filename}` },
      { headers: { "X-Content-Type-Options": "nosniff" } }
    );
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
