import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { exportBusinessDataAsync, getBusinessByIdAsync } from "@/lib/db";
import { safeCsvCell } from "@/lib/security";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const session = await getServerSession();
  const bundle = await getBusinessByIdAsync(id);
  if (!bundle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!session || (session.role !== "admin" && session.userId !== bundle.business.ownerId)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await exportBusinessDataAsync(id);
  if (!data) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const safeSlug = bundle.business.slug.replace(/[^a-z0-9-]/gi, "") || "business";
  const format = new URL(req.url).searchParams.get("format") || "json";

  if (format === "csv") {
    const header = [
      "Date",
      "Customer Name",
      "Phone",
      "Service",
      "Slot",
      "Message",
      "Status",
      "Notes",
      "Source",
    ];
    const rows = data.enquiries.map((e) =>
      [
        e.createdAt,
        e.customerName,
        e.customerPhone,
        e.serviceName,
        e.preferredSlot,
        e.message,
        e.status,
        e.notes,
        e.source,
      ]
        .map(safeCsvCell)
        .join(",")
    );
    const csv = [header.join(","), ...rows].join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeSlug}-leads.csv"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeSlug}-export.json"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
