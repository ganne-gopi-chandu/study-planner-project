import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { completeTask } from "@/lib/schedulingService";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { actualDuration, quizScore, confidence, focusScore } = await req.json();
  if (typeof actualDuration !== "number" || actualDuration < 0) {
    return NextResponse.json({ error: "actualDuration (hours) is required" }, { status: 400 });
  }

  const quiz =
    typeof quizScore === "number" && typeof confidence === "number"
      ? { quizScore, confidence }
      : undefined;

  try {
    const result = await completeTask(
      user.id,
      params.id,
      actualDuration,
      quiz,
      typeof focusScore === "number" ? focusScore : null
    );
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
