import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { getBusinessByIdAsync, replaceServicesAsync } from "@/lib/db";
import { checkSameOrigin } from "@/lib/security";
import { serviceInputSchema } from "@/lib/validation";

const payloadSchema = z.object({
  services: z.array(serviceInputSchema).max(40),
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
        { error: parsed.error.issues[0]?.message || "Invalid services" },
        { status: 400 }
      );
    }
    const services = await replaceServicesAsync(
      id,
      parsed.data.services.map((s, idx) => ({
        ...s,
        id: s.id || "",
        sortOrder: idx,
      }))
    );
    return NextResponse.json({ ok: true, services });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save services" },
      { status: 500 }
    );
  }
}
