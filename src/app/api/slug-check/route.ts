import { NextResponse } from "next/server";
import { isSlugAvailableAsync } from "@/lib/db";
import { slugSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = (searchParams.get("slug") || "").trim().toLowerCase();
  const excludeId = searchParams.get("excludeId") || undefined;

  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    return NextResponse.json({
      available: false,
      error: parsed.error.issues[0]?.message || "Invalid link name",
    });
  }

  const available = await isSlugAvailableAsync(parsed.data, excludeId);
  return NextResponse.json({
    available,
    error: available ? "" : "This link name is already taken",
  });
}
