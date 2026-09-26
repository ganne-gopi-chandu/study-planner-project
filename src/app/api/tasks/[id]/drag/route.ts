import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { evaluateDrag, resolveDrag } from "@/lib/schedulingService";
import { getTask, updateTask } from "@/lib/repo";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { targetDay } = await req.json();
  if (!targetDay) return NextResponse.json({ error: "targetDay is required" }, { status: 400 });

  const task = await getTask(params.id);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const { check, options } = await evaluateDrag(user.id, params.id, targetDay);

  if (!options) {
    // no trade-off -> silent move (Step 5.C intro: "still supported, on top of the automatic engine")
    const updated = await updateTask(params.id, { scheduledDay: targetDay, isManuallyEdited: true });
    return NextResponse.json({ moved: true, task: updated, check });
  }

  return NextResponse.json({ moved: false, check, options });
}
