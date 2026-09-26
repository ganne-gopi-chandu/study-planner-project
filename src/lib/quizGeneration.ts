/**
 * Post-session quiz / learning verification — Phase 2, Section 2b.
 *
 * Grading happens client-side (the correct answer is sent along with the
 * question). This is a deliberate simplification: it's a personal study
 * tool, not an adversarial testing platform, so there's no incentive to
 * cheat the grading and no need for a server-side answer-check round trip.
 */

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface QuizDraft {
  questions: QuizQuestion[];
  usedAi: boolean;
}

export async function generateQuiz(
  chapter: string,
  subjectName: string
): Promise<QuizDraft> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    try {
      return await generateWithClaude(apiKey, chapter, subjectName);
    } catch (err) {
      console.error("Quiz generation via Claude failed, falling back:", err);
    }
  }
  return { questions: [], usedAi: false };
}

async function generateWithClaude(
  apiKey: string,
  chapter: string,
  subjectName: string
): Promise<QuizDraft> {
  const Anthropic = (await import("@anthropic-ai/sdk")).default;
  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1200,
    messages: [
      {
        role: "user",
        content:
          `Write 3 short multiple-choice questions (4 options each) testing basic understanding of ` +
          `the chapter "${chapter}" in ${subjectName}, at a level appropriate for an Indian competitive-exam ` +
          `or board-exam student who just finished a study session on it. ` +
          `Respond with STRICT JSON only, no prose, no markdown fences: ` +
          `{"questions": [{"question": string, "options": [string, string, string, string], "correctIndex": number}]}`,
      },
    ],
  });

  const textBlock = response.content.find((b: any) => b.type === "text") as
    | { type: "text"; text: string }
    | undefined;
  if (!textBlock) throw new Error("No text in Claude response");

  const cleaned = textBlock.text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);
  return { questions: parsed.questions ?? [], usedAi: true };
}
