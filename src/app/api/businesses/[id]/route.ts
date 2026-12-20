import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { deleteBusinessAsync, getBusinessByIdAsync, updateBusinessAsync } from "@/lib/db";
import { checkSameOrigin } from "@/lib/security";
import { businessUpdateSchema } from "@/lib/validation";

function canAccess(
  session: { userId: string; role: "owner" | "admin" } | null,
  ownerId: string
): boolean {
  if (!session) return false;
  return session.role === "admin" || session.userId === ownerId;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getServerSession();
  const bundle = await getBusinessByIdAsync(id);
  if (!bundle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccess(session, bundle.business.ownerId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(bundle);
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;
  const { id } = await context.params;
  const session = await getServerSession();
  const bundle = await getBusinessByIdAsync(id);
  if (!bundle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccess(session, bundle.business.ownerId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = businessUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid fields" },
        { status: 400 }
      );
    }
    const updated = await updateBusinessAsync(id, parsed.data);
    return NextResponse.json({ ok: true, business: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;
  const { id } = await context.params;
  const session = await getServerSession();
  const bundle = await getBusinessByIdAsync(id);
  if (!bundle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccess(session, bundle.business.ownerId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await deleteBusinessAsync(id);
  return NextResponse.json({ ok: true });
}
