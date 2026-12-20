import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getBusinessByIdAsync, getBusinessMetricsAsync } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getServerSession();
  const bundle = await getBusinessByIdAsync(id);
  if (!bundle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!session || (session.role !== "admin" && session.userId !== bundle.business.ownerId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ metrics: await getBusinessMetricsAsync(id) });
}
