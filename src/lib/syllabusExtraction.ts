/**
 * Syllabus upload — the "zero-setup" entry point (Section 4, Phase 1b).
 *
 * Extracted data is ALWAYS returned as a draft for the student to review and
 * edit before anything is written to Subject/Topic (Section 3, "never
 * auto-committed" / Section 6 screen 2 "syllabus review screen").
 */

export interface ExtractedTopic {
  chapter: string;
  weightage?: number; // 0-100, if the syllabus states marks weightage
}
export interface ExtractedSubject {
  name: string;
  topics: ExtractedTopic[];
}
export interface ExtractionDraft {
  examDateGuess: string | null;
  subjects: ExtractedSubject[];
  usedAi: boolean;
}

export async function extractSyllabus(
  text: string,
  fileBase64: string | null,
  mediaType: string | null
): Promise<ExtractionDraft> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (apiKey && fileBase64 && mediaType) {
    try {
      return await extractWithClaude(apiKey, fileBase64, mediaType);
    } catch (err) {
      console.error("Claude extraction failed, falling back to heuristic parser:", err);
    }
  }

  return heuristicExtract(text);
}

async function extractWithClaude(
  apiKey: string,
  fileBase64: string,
  mediaType: string
): Promise<ExtractionDraft> {
  const Anthropic = (await import("@anthropic-ai/sdk")).default;
  const client = new Anthropic({ apiKey });

  const isPdf = mediaType === "application/pdf";
  const content: any[] = [
    {
      type: isPdf ? "document" : "image",
      source: { type: "base64", media_type: mediaType, data: fileBase64 },
    },
    {
      type: "text",
      text:
        "Extract this syllabus into strict JSON only (no prose, no markdown fences): " +
        '{"examDateGuess": string|null, "subjects": [{"name": string, "topics": [{"chapter": string, "weightage": number|null}]}]}. ' +
        "weightage is the marks weightage percentage for that chapter if stated, else null.",
    },
  ];

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 4000,
    messages: [{ role: "user", content }],
  });

  const textBlock = response.content.find((b: any) => b.type === "text") as
    | { type: "text"; text: string }
    | undefined;
  if (!textBlock) throw new Error("No text in Claude response");

  const cleaned = textBlock.text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);
  return {
    examDateGuess: parsed.examDateGuess ?? null,
    subjects: parsed.subjects ?? [],
    usedAi: true,
  };
}

/**
 * Fallback heuristic parser — used when no ANTHROPIC_API_KEY is configured.
 * Looks for simple "Subject:" / numbered chapter lines. Deliberately
 * conservative: it's meant to give the student *something* to edit on the
 * review screen, not a perfect extraction.
 */
function heuristicExtract(text: string): ExtractionDraft {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const subjects: ExtractedSubject[] = [];
  let current: ExtractedSubject | null = null;
  let examDateGuess: string | null = null;

  const dateRegex = /\b(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})\b/;
  const subjectHeaderRegex = /^(subject|unit)\s*[:\-]?\s*(.+)$/i;
  const chapterLineRegex = /^(?:\d+[.)]|chapter\s*\d+[:\-]?|[-*•])\s*(.+)$/i;

  for (const line of lines) {
    const dateMatch = line.match(dateRegex);
    if (dateMatch && !examDateGuess) examDateGuess = dateMatch[1];

    const subjMatch = line.match(subjectHeaderRegex);
    if (subjMatch) {
      current = { name: subjMatch[2].trim(), topics: [] };
      subjects.push(current);
      continue;
    }

    const chapterMatch = line.match(chapterLineRegex);
    if (chapterMatch) {
      if (!current) {
        current = { name: "General", topics: [] };
        subjects.push(current);
      }
      current.topics.push({ chapter: chapterMatch[1].trim() });
      continue;
    }

    // Bare line with no bullet, 3-80 chars, not the first couple of lines ->
    // treat as a possible chapter title so short plain lists still work.
    if (current && line.length > 2 && line.length < 80) {
      current.topics.push({ chapter: line });
    }
  }

  if (subjects.length === 0) {
    subjects.push({
      name: "General",
      topics: lines.slice(0, 20).map((l) => ({ chapter: l })),
    });
  }

  return { examDateGuess, subjects, usedAi: false };
}
