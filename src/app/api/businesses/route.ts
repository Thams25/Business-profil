import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { createBusinessFromOnboardingAsync, listOwnerBusinessesAsync } from "@/lib/db";
import { checkSameOrigin } from "@/lib/security";
import { onboardingSchema } from "@/lib/validation";

const MAX_BUSINESSES_PER_OWNER = 5;

export async function GET() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const businesses = await listOwnerBusinessesAsync(session.userId, session.role);
  return NextResponse.json({ businesses });
}

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (session.role !== "admin") {
    const existing = await listOwnerBusinessesAsync(session.userId, session.role);
    if (existing.length >= MAX_BUSINESSES_PER_OWNER) {
      return NextResponse.json(
        { error: `Maximum ${MAX_BUSINESSES_PER_OWNER} profiles per owner account.` },
        { status: 403 }
      );
    }
  }

  try {
    const body = await req.json();
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.length ? `${issue.path.join(".")}: ` : "";
      return NextResponse.json(
        { error: `${field}${issue?.message || "Please check your details"}` },
        { status: 400 }
      );
    }

    const bundle = await createBusinessFromOnboardingAsync({
      ownerId: session.userId,
      ...parsed.data,
    });
    return NextResponse.json({ ok: true, ...bundle }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create profile" },
      { status: 400 }
    );
  }
}
