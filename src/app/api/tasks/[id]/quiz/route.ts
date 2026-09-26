import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getTask, getTopic, getSubjectById, checkAndConsumeAiQuota } from "@/lib/repo";
import { generateQuiz } from "@/lib/quizGeneration";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const task = await getTask(params.id);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
  const topic = await getTopic(task.topicId);
  if (!topic) return NextResponse.json({ error: "Topic not found" }, { status: 404 });

  const quota = await checkAndConsumeAiQuota(user.id, "quiz_generate");
  if (!quota.allowed) {
    return NextResponse.json(
      { error: "You've hit today's quiz-generation limit. Try again tomorrow, or just rate your confidence instead." },
      { status: 429 }
    );
  }

  const subject = await getSubjectById(topic.subjectId);

  const draft = await generateQuiz(topic.chapter, subject?.name ?? "");
  return NextResponse.json({ ...draft, remaining: quota.remaining });
}
