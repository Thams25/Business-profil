import { NextResponse } from "next/server";
import { isSlugAvailable } from "@/lib/store";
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

  const available = isSlugAvailable(parsed.data, excludeId);
  return NextResponse.json({
    available,
    error: available ? "" : "This link name is already taken",
  });
}
