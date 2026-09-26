"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { subjectColor } from "@/lib/subjectColor";
import { BookOpen, CheckCircle2, Flame, ChevronDown, ChevronUp, Star } from "lucide-react";

interface SyllabusManagerProps {
  perExam?: any[];
}

export function SyllabusManager({ perExam: propPerExam }: SyllabusManagerProps) {
  const [data, setData] = useState<any[]>(propPerExam || []);
  const [loading, setLoading] = useState(!propPerExam || propPerExam.length === 0);
  const [expandedExam, setExpandedExam] = useState<string | null>(null);

  useEffect(() => {
    if (propPerExam && propPerExam.length > 0) {
      setData(propPerExam);
      setExpandedExam(propPerExam[0].examId);
      setLoading(false);
      return;
    }

    async function load() {
      setLoading(true);
      try {
        const res = await api.progress();
        if (res?.perExam) {
          setData(res.perExam);
          if (res.perExam.length > 0) setExpandedExam(res.perExam[0].examId);
        }
      } catch {
        // Fallback
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [propPerExam]);

  if (loading) {
    return (
      <div className="glass-card rounded-3xl p-6 text-center text-purple-200/70 text-xs font-medium">
        Loading syllabus chapter breakdown...
      </div>
    );
  }

  if (data.length === 0) return null;

  return (
    <div className="glass-card rounded-3xl p-6 border border-white/10 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <BookOpen size={20} className="text-purple-400" /> Exam Syllabus & Chapter Breakdown
          </h2>
          <p className="text-xs font-medium text-purple-200/70 mt-0.5">
            Chapters requiring high yield revision or extra focus are flagged automatically.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {data.map((exam) => {
          const isExpanded = expandedExam === exam.examId;
          const chapters = exam.topicBreakdown || [];

          return (
            <div
              key={exam.examId}
              className="rounded-2xl border border-white/10 bg-[#171233]/80 overflow-hidden transition-all"
            >
              {/* Exam Header Bar */}
              <button
                onClick={() => setExpandedExam(isExpanded ? null : exam.examId)}
                className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-all text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300 font-bold text-xs">
                    {exam.examName.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <span className="font-bold text-white text-base block">{exam.examName}</span>
                    <span className="text-xs text-purple-200/60 font-mono">
                      {exam.syllabusPercent}% Covered · {exam.doneHours}h / {exam.plannedHours}h Done
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-purple-300/80">
                  {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </div>
              </button>

              {/* Chapter Breakdown */}
              {isExpanded && (
                <div className="p-4 pt-0 space-y-2 border-t border-white/5">
                  <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {chapters.map((ch: any, idx: number) => (
                      <div
                        key={idx}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs transition-all ${
                          ch.isStarred
                            ? "border-amber-500/40 bg-amber-500/10 shadow-sm shadow-amber-500/10"
                            : "border-white/5 bg-black/20"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <CheckCircle2
                            size={16}
                            className={ch.needsExtraFocus ? "text-amber-400" : "text-emerald-400"}
                          />
                          <span className="font-semibold text-white">{ch.chapter}</span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {ch.isStarred && (
                            <span className="inline-flex items-center gap-1 font-bold text-[10px] text-amber-300 bg-amber-500/25 border border-amber-400/50 px-2 py-0.5 rounded-full shadow-sm">
                              <Star size={11} className="fill-amber-300 text-amber-300" /> Important
                            </span>
                          )}
                          {ch.needsExtraFocus && (
                            <span className="inline-flex items-center gap-1 font-bold text-[10px] text-rose-300 bg-rose-500/20 border border-rose-500/30 px-2 py-0.5 rounded-full">
                              <Flame size={11} /> High Focus
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
