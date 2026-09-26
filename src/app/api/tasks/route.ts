import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  listTasksForUser,
  createTask,
  listTopicsByIds,
  listSubjectsByIds,
  listExamsByIds,
} from "@/lib/repo";
import type { StudyTask } from "@/lib/types";

/** Same fix as the scheduling engine's earlier N+1 issue: batch-fetch all
 * topics/subjects/exams referenced by this task list in 3 queries total,
 * instead of 3 queries PER task in a sequential loop — which is what was
 * making Today/Week/Calendar hang once there were enough tasks (they all
 * call this route; Profile/Progress don't, which is why only those three
 * were stuck). */
async function enrich(tasks: StudyTask[]) {
  const topicIds = tasks.map((t) => t.topicId);
  const topicsById = await listTopicsByIds(topicIds);

  const subjectIds = Array.from(topicsById.values()).map((t) => t.subjectId);
  const subjectsById = await listSubjectsByIds(subjectIds);

  const examIds = tasks.map((t) => t.examId).filter((id): id is string => !!id);
  const examsById = await listExamsByIds(examIds);

  return tasks.map((t) => {
    const topic = topicsById.get(t.topicId);
    const subject = topic ? subjectsById.get(topic.subjectId) : undefined;
    const exam = t.examId ? examsById.get(t.examId) : undefined;
    return {
      ...t,
      topicChapter: topic?.chapter ?? "Unknown topic",
      subjectName: subject?.name ?? "",
      examName: exam?.name ?? "",
      importanceWeight: topic?.importanceWeight ?? 1.0,
      weaknessFactor: topic?.weaknessFactor ?? 1.0,
      difficultyFactor: topic?.difficultyFactor ?? 1.0,
    };
  });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const tasks = await listTasksForUser(user.id);
  return NextResponse.json({ tasks: await enrich(tasks) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();
  const { topicId, examId, taskType, plannedDuration, scheduledDay } = body;
  if (!topicId || !taskType || !plannedDuration || !scheduledDay) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // Custom, student-added task — always starts as manually edited/fixed,
  // per Section 3 "student can add a custom task."
  const task = await createTask({
    topicId,
    examId: examId ?? null,
    examTagIds: examId ? [examId] : [],
    taskType,
    plannedDuration,
    scheduledDay,
    scheduledStart: null,
    deadline: null,
    status: "PENDING",
    isManuallyEdited: true,
  });
  return NextResponse.json({ task }, { status: 201 });
}
