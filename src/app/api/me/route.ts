import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserGamificationStats, updateUser } from "@/lib/repo";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 200 });
  const stats = await getUserGamificationStats(user.id);
  return NextResponse.json({ user, stats });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const patch = await req.json();
  // isMinor / parentEmail drive the Section 9 parental-consent flow.
  const updated = await updateUser(user.id, {
    name: patch.name ?? user.name,
    isMinor: patch.isMinor ?? user.isMinor,
    parentEmail: patch.parentEmail ?? user.parentEmail,
  });
  return NextResponse.json({ user: updated });
}
