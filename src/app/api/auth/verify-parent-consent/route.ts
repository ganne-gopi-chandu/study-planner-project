import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { verifyParentConsent } from "@/lib/repo";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { code } = await req.json();
  if (!code) return NextResponse.json({ error: "Code is required" }, { status: 400 });

  const updated = await verifyParentConsent(user.id, code);
  if (!updated) return NextResponse.json({ error: "Invalid or expired code" }, { status: 401 });

  return NextResponse.json({ user: updated });
}
