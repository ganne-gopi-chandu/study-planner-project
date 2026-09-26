import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { extractSyllabus } from "@/lib/syllabusExtraction";
import { checkAndConsumeAiQuota } from "@/lib/repo";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();
  const { pastedText, fileBase64, mediaType } = body as {
    pastedText?: string;
    fileBase64?: string;
    mediaType?: string;
  };

  if (!pastedText && !fileBase64) {
    return NextResponse.json(
      { error: "Provide pasted syllabus text or upload a PDF/photo" },
      { status: 400 }
    );
  }

  if (fileBase64 && mediaType && !process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({
      draft: { examDateGuess: null, subjects: [], usedAi: false },
      notice:
        "AI extraction isn't configured (no ANTHROPIC_API_KEY set) — you can paste the syllabus as text instead, or type subjects/chapters manually on the next screen.",
    });
  }

  // AI cost control (Section 2c) — applies to both LLM-calling features:
  // syllabus extraction (Phase 1) and quiz generation (Phase 2).
  if (fileBase64 && mediaType) {
    const quota = await checkAndConsumeAiQuota(user.id, "syllabus_extract");
    if (!quota.allowed) {
      return NextResponse.json(
        { error: "You've hit today's AI-extraction limit. Paste the syllabus as text or type it manually instead." },
        { status: 429 }
      );
    }
  }

  const draft = await extractSyllabus(pastedText ?? "", fileBase64 ?? null, mediaType ?? null);
  return NextResponse.json({ draft });
}
