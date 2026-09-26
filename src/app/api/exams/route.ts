import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createExam,
  listExams,
  getOrCreateSubject,
  linkExamSubject,
  getOrCreateTopic,
  listSubjectsForExam,
  listTopicsForSubjects,
} from "@/lib/repo";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const rawExams = await listExams(user.id);
  const exams = [];
  for (const exam of rawExams) {
    const subjects = await listSubjectsForExam(exam.id);
    const topics = await listTopicsForSubjects(subjects.map((s) => s.id));
    exams.push({ ...exam, subjects, topics });
  }
  return NextResponse.json({ exams });
}

interface TopicInput {
  chapter: string;
  baselineEstimatedHours?: number;
  importanceWeight?: number;
}
interface SubjectInput {
  name: string;
  weightage?: number;
  topics: TopicInput[];
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  if (user.isMinor && !user.parentConsentGiven) {
    return NextResponse.json(
      { error: "Parental consent is required before adding an exam. Finish that step first." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const { name, date, priority, targetScore, subjects, examType } = body as {
    name: string;
    date: string;
    priority?: number;
    targetScore?: string;
    subjects: SubjectInput[];
    examType?: string;
  };

  if (!name || !date) {
    return NextResponse.json({ error: "Exam name and date are required" }, { status: 400 });
  }

  const exam = await createExam({
    userId: user.id,
    name,
    date,
    priority: priority ?? 1,
    targetScore: targetScore ?? null,
    examType: examType ?? null,
  });

  for (const s of subjects ?? []) {
    const subject = await getOrCreateSubject(s.name);
    await linkExamSubject(exam.id, subject.id, s.weightage ?? 1.0);
    for (const t of s.topics ?? []) {
      await getOrCreateTopic({
        subjectId: subject.id,
        chapter: t.chapter,
        baselineEstimatedHours: t.baselineEstimatedHours ?? 2,
        importanceWeight: t.importanceWeight ?? 1.0,
      });
    }
  }

  return NextResponse.json({ exam }, { status: 201 });
}
