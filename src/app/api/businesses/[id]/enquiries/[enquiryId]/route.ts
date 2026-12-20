import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getBusinessByIdAsync, updateEnquiryAsync } from "@/lib/db";
import { checkSameOrigin } from "@/lib/security";
import { updateEnquirySchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; enquiryId: string }> }
) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;
  const { id, enquiryId } = await context.params;
  const session = await getServerSession();
  const bundle = await getBusinessByIdAsync(id);
  if (!bundle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!session || (session.role !== "admin" && session.userId !== bundle.business.ownerId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = updateEnquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update" }, { status: 400 });
    }
    const enquiry = await updateEnquiryAsync(enquiryId, id, parsed.data);
    if (!enquiry) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    return NextResponse.json({ ok: true, enquiry });
  } catch {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
