import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getExam,
  deleteExam,
  updateExam,
  getOrCreateSubject,
  linkExamSubject,
  getOrCreateTopic,
  updateTopicDetails,
  deleteTopic,
  listSubjectsForExam,
  listTopicsForSubjects,
} from "@/lib/repo";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } | Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

    const resolvedParams = await Promise.resolve(params);
    const id = resolvedParams.id;
    const body = await req.json();

    const exam = await getExam(id);
    if (!exam || exam.userId !== user.id) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    const { name, date, priority, targetScore, examType, subjects, deletedTopicIds } = body as {
      name?: string;
      date?: string;
      priority?: number;
      targetScore?: string;
      examType?: string;
      subjects?: any[];
      deletedTopicIds?: string[];
    };

    // 1. Update core exam metadata
    const updated = await updateExam(id, { name, date, priority, targetScore, examType });

    // 2. Process topic deletions
    if (deletedTopicIds && Array.isArray(deletedTopicIds)) {
      for (const tId of deletedTopicIds) {
        await deleteTopic(tId).catch(() => {});
      }
    }

    // 3. Process subject & topic updates/additions
    if (subjects && Array.isArray(subjects)) {
      for (const s of subjects) {
        if (!s.name) continue;
        const subject = await getOrCreateSubject(s.name);
        await linkExamSubject(id, subject.id, s.weightage ?? 1.0);
        for (const t of s.topics ?? []) {
          if (t.id) {
            await updateTopicDetails(t.id, {
              chapter: t.chapter,
              baselineEstimatedHours: t.baselineEstimatedHours,
              importanceWeight: t.importanceWeight,
            });
          } else if (t.chapter) {
            await getOrCreateTopic({
              subjectId: subject.id,
              chapter: t.chapter,
              baselineEstimatedHours: t.baselineEstimatedHours ?? 2,
              importanceWeight: t.importanceWeight ?? 1.0,
            });
          }
        }
      }
    }

    // 4. Return refreshed exam with updated subjects & topics
    const currentSubjects = await listSubjectsForExam(id);
    const currentTopics = await listTopicsForSubjects(currentSubjects.map((s) => s.id));

    return NextResponse.json({
      exam: {
        ...updated,
        subjects: currentSubjects,
        topics: currentTopics,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update exam" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } | Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

    const resolvedParams = await Promise.resolve(params);
    const id = resolvedParams.id;

    const exam = await getExam(id);
    if (!exam || exam.userId !== user.id) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }
    await deleteExam(id);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Error deleting exam:", err);
    return NextResponse.json({ error: err.message || "Failed to delete exam" }, { status: 500 });
  }
}
