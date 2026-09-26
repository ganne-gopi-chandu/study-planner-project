import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { recordMockTest, listMockTestsForUser } from "@/lib/schedulingService";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const examId = req.nextUrl.searchParams.get("examId") ?? undefined;
  const tests = await listMockTestsForUser(user.id, examId);
  return NextResponse.json({ tests });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();
  const { examId, name, date, subjectScores } = body as {
    examId: string;
    name: string;
    date: string;
    subjectScores: { subjectId: string; obtained: number; max: number }[];
  };

  if (!examId || !name || !date || !subjectScores?.length) {
    return NextResponse.json({ error: "examId, name, date and subjectScores are required" }, { status: 400 });
  }

  const test = await recordMockTest({ userId: user.id, examId, name, date, subjectScores });
  return NextResponse.json({ test }, { status: 201 });
}
