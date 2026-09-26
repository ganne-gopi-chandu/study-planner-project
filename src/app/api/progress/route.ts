import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listExams, listSubjectsForExam, listTopicsForSubjects, listTasksForUser } from "@/lib/repo";
import { computeExamFeasibility } from "@/lib/schedulingService";
import { requiredTime } from "@/lib/planningEngine";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const exams = await listExams(user.id);
  const tasks = await listTasksForUser(user.id);

  const perExam = [];
  for (const exam of exams) {
    const subjects = await listSubjectsForExam(exam.id);
    const topics = await listTopicsForSubjects(subjects.map((s) => s.id));
    const totalRequired = topics.reduce((s, t) => s + requiredTime(t), 0);

    const examTasks = tasks.filter(
      (t) => t.examId === exam.id || t.examTagIds.includes(exam.id)
    );
    const plannedHours = examTasks.reduce((s, t) => s + t.plannedDuration, 0);
    const doneHours = examTasks
      .filter((t) => t.status === "DONE")
      .reduce((s, t) => s + t.plannedDuration, 0);
    const missedCount = examTasks.filter((t) => t.status === "MISSED").length;

    const syllabusPercent =
      totalRequired > 0 ? Math.min(100, Math.round((doneHours / totalRequired) * 100)) : 0;

    perExam.push({
      examId: exam.id,
      examName: exam.name,
      examDate: exam.date,
      syllabusPercent,
      plannedHours: Math.round(plannedHours * 100) / 100,
      doneHours: Math.round(doneHours * 100) / 100,
      missedCount,
      feasibility: await computeExamFeasibility(user.id, exam.id),
      topicBreakdown: topics.map((t) => ({
        chapter: t.chapter,
        importanceWeight: t.importanceWeight,
        isStarred: t.importanceWeight >= 1.2 || t.difficultyFactor >= 1.3 || t.weaknessFactor >= 1.3,
        needsExtraFocus: t.difficultyFactor >= 1.3 || t.weaknessFactor >= 1.3,
      })),
    });
  }

  return NextResponse.json({ perExam });
}
