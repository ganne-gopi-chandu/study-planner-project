import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateWeek, generatePlanUntilExam } from "@/lib/schedulingService";

// Full-plan generation (mode: "full") can take a while for an exam far out
// with many topics — extend the serverless function timeout on platforms
// that support it. Note: on Vercel's free Hobby tier this setting is
// capped at 10s regardless (Vercel enforces the platform max, not this
// value) — see README "Known limits" for what that means in practice.
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();

  // { mode: "full" } (optionally { examId }) plans every week from now
  // through the exam date, not just the current week.
  if (body.mode === "full") {
    const result = await generatePlanUntilExam(user.id, body.examId);
    return NextResponse.json(result);
  }

  const { weekStart } = body;
  if (!weekStart) {
    return NextResponse.json({ error: "weekStart (ISO date) is required" }, { status: 400 });
  }

  const result = await generateWeek(user.id, weekStart);
  return NextResponse.json(result);
}
