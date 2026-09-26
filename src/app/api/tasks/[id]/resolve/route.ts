import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { resolveDrag } from "@/lib/schedulingService";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { targetDay, choice } = await req.json();
  if (!targetDay || !choice) {
    return NextResponse.json({ error: "targetDay and choice are required" }, { status: 400 });
  }

  try {
    const result = await resolveDrag(user.id, params.id, targetDay, choice);
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
