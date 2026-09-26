"use client";

import { useState } from "react";
import { CheckCircle, Sparkles, HelpCircle, ArrowRight } from "lucide-react";

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export function QuizModal({
  chapter,
  questions,
  onSubmit,
  onSkip,
}: {
  chapter: string;
  questions: QuizQuestion[];
  onSubmit: (quizScore: number, confidence: number) => void;
  onSkip: (confidence: number) => void;
}) {
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [confidence, setConfidence] = useState(4);
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = questions.length === 0 || answers.every((a) => a !== null);

  function submit() {
    const correct = answers.filter((a, i) => a === questions[i]?.correctIndex).length;
    const score = questions.length > 0 ? correct / questions.length : confidence / 5;
    setSubmitted(true);
    onSubmit(score, confidence / 5);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm animate-fade-in">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-panel p-7 shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-tealsoft px-3 py-1 text-xs font-semibold text-teal">
            <Sparkles size={14} /> Quick Check
          </span>
          <span className="text-xs font-mono text-inkmuted">Post-Session Quiz</span>
        </div>

        <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink">{chapter}</h2>
        <p className="mt-1 text-sm text-inkmuted">
          {questions.length > 0
            ? "Answer a quick check question to boost mastery."
            : "Rate your confidence level to help adjust future review schedule."}
        </p>

        {questions.map((q, qi) => (
          <div key={qi} className="mt-5 rounded-2xl border border-line/80 bg-paper/60 p-4 space-y-3">
            <div className="flex items-start gap-2">
              <HelpCircle size={18} className="text-brand shrink-0 mt-0.5" />
              <p className="text-sm font-semibold text-ink leading-snug">{q.question}</p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              {q.options.map((opt, oi) => {
                const isSelected = answers[qi] === oi;
                return (
                  <button
                    key={oi}
                    disabled={submitted}
                    onClick={() =>
                      setAnswers((a) => a.map((v, idx) => (idx === qi ? oi : v)))
                    }
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition-all ${
                      isSelected
                        ? "border-brand bg-brandsoft/70 text-brand shadow-sm font-semibold"
                        : "border-line bg-panel text-inkmuted hover:border-brand/40 hover:bg-paper hover:text-ink"
                    }`}
                  >
                    <span>{opt}</span>
                    {isSelected && <CheckCircle size={16} className="text-brand shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="mt-6 rounded-2xl border border-line/80 bg-panel p-4 space-y-2">
          <div className="flex justify-between items-center text-sm font-medium text-ink">
            <span>Confidence Rating</span>
            <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-brandsoft text-brand">
              {confidence} / 5 Stars
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            value={confidence}
            onChange={(e) => setConfidence(Number(e.target.value))}
            className="w-full accent-brand cursor-pointer"
          />
          <div className="flex justify-between text-[11px] font-medium text-inkmuted">
            <span>Needs Practice</span>
            <span>Mastered</span>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={submit}
            disabled={!allAnswered}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-purple-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:hover:scale-100"
          >
            <span>Complete & Record</span>
            <ArrowRight size={16} />
          </button>
          <button
            onClick={() => onSkip(confidence / 5)}
            className="rounded-2xl border border-line bg-panel px-4 py-3.5 text-xs font-semibold text-inkmuted hover:border-ink hover:text-ink transition-all"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

