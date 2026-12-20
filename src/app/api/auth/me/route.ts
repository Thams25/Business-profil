import { NextResponse } from "next/server";
import { getAuthMode, getServerSession } from "@/lib/auth";

export async function GET() {
  const mode = getAuthMode();
  const session = await getServerSession();
  if (!session) return NextResponse.json({ mode, user: null });
  return NextResponse.json({
    mode,
    user: {
      id: session.userId,
      phone: session.phone,
      email: session.email || "",
      name: session.name,
      role: session.role,
    },
  });
}
