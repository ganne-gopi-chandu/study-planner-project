import { NextResponse } from "next/server";
import { EXAM_PRESETS } from "@/lib/examPresets";

export async function GET() {
  // Trim topics out of the list view — the full topic list is fetched
  // per-preset when the student picks one, to keep this payload light.
  const presets = EXAM_PRESETS.map((p) => ({
    key: p.key,
    label: p.label,
    category: p.category,
    subjectNames: p.subjects.map((s) => s.name),
  }));
  return NextResponse.json({ presets });
}
