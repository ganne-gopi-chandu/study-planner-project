import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getTask, deleteTask, verifyTaskOwner } from "@/lib/repo";
import { applyManualEdit, unlockManualEdit } from "@/lib/schedulingService";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();
  if (body.unlock) {
    const updated = await unlockManualEdit(user.id, params.id);
    return NextResponse.json({ task: updated });
  }

  const updated = await applyManualEdit(user.id, params.id, {
    plannedDuration: body.plannedDuration,
    scheduledDay: body.scheduledDay,
    taskType: body.taskType,
  });
  return NextResponse.json({ task: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const isOwner = await verifyTaskOwner(params.id, user.id);
  if (!isOwner) return NextResponse.json({ error: "Task not found or unauthorized" }, { status: 404 });

  await deleteTask(params.id);
  return NextResponse.json({ ok: true });
}
