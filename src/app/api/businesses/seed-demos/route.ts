import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { seedDemoProfilesForUserAsync } from "@/lib/db";
import { isNeonConfigured } from "@/lib/neon";
import { checkRateLimit, checkSameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  const csrf = checkSameOrigin(req);
  if (csrf) return csrf;

  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isNeonConfigured()) {
    return NextResponse.json({ ok: true, created: 0 });
  }

  const limit = checkRateLimit(`seed-demos:${session.userId}`, 3, 60_000 * 10);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Please wait before seeding again." }, { status: 429 });
  }

  try {
    const created = await seedDemoProfilesForUserAsync(session.userId);
    return NextResponse.json({ ok: true, created });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not load demo templates" },
      { status: 500 }
    );
  }
}
