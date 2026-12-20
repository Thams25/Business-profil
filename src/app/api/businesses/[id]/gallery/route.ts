import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { getBusinessByIdAsync, replaceGalleryAsync } from "@/lib/db";
import { checkSameOrigin } from "@/lib/security";
import { galleryInputSchema } from "@/lib/validation";

const payloadSchema = z.object({
  gallery: z.array(galleryInputSchema).max(24),
});

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;
  const { id } = await context.params;
  const session = await getServerSession();
  const bundle = await getBusinessByIdAsync(id);
  if (!bundle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!session || (session.role !== "admin" && session.userId !== bundle.business.ownerId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = payloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid gallery" },
        { status: 400 }
      );
    }
    const gallery = await replaceGalleryAsync(
      id,
      parsed.data.gallery.map((g, idx) => ({
        ...g,
        id: g.id || "",
        sortOrder: idx,
      }))
    );
    return NextResponse.json({ ok: true, gallery });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save gallery" },
      { status: 500 }
    );
  }
}
