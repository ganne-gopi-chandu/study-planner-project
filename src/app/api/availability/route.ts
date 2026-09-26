import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { upsertAvailability, listAvailability } from "@/lib/repo";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json({ availability: await listAvailability(user.id) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();
  const entries = Array.isArray(body) ? body : [body];

  const saved = [];
  for (const e of entries) {
    saved.push(
      await upsertAvailability({
        id: "", // filled by repo if new
        userId: user.id,
        day: e.day,
        collegeHours: e.collegeHours ?? 0,
        sleepHours: e.sleepHours ?? 8,
        commuteHours: e.commuteHours ?? 0,
        freeHours: e.freeHours,
      })
    );
  }
  return NextResponse.json({ availability: saved });
}
