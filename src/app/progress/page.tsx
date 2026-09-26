"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/TopNav";
import { FeasibilityBadge } from "@/components/FeasibilityBadge";
import { SyllabusManager } from "@/components/SyllabusManager";
import { LoadingSkeleton, ErrorState, EmptyState } from "@/components/StateViews";
import { api } from "@/lib/apiClient";
import { TrendingUp, Award, AlertTriangle, Plus, CheckCircle2, Clock, Calendar, BarChart3 } from "lucide-react";

export default function ProgressPage() {
  const router = useRouter();
  const [perExam, setPerExam] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [mockTests, setMockTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openLogFor, setOpenLogFor] = useState<string | null>(null);

  async function load() {
    setLoadError(null);
    try {
      const me = await api.me();
      if (!me.user) {
        router.replace("/onboarding");
        return;
      }
      const [{ perExam }, { exams }, { tests }] = await Promise.all([
        api.progress(),
        api.listExams(),
        api.listMockTests(),
      ]);
      setPerExam(perExam);
      setExams(exams);
      setMockTests(tests);
    } catch (err: any) {
      setLoadError(err.message || "Couldn't load progress.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-4xl px-5 py-8 pb-28 md:pb-10">
          <LoadingSkeleton rows={2} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-4xl px-5 py-8 pb-28 md:pb-10">
          <ErrorState message={loadError} onRetry={load} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <TopNav />
      <main className="mx-auto max-w-4xl px-5 py-8 pb-28 md:pb-10 space-y-6 animate-fade-in">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand flex items-center gap-1.5">
            <TrendingUp size={14} /> Analytics & Feasibility
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Exam Mastery</h1>
          <p className="mt-1 text-sm text-inkmuted">
            Independent progress tracking per exam target — syllabus coverage, velocity, and mock scores.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {perExam.length === 0 && (
            <EmptyState
              title="No Active Exam Targets"
              body="Configure an exam date and syllabus to track feasibility and mock test performance."
              action={{ label: "Add Exam Schedule", onClick: () => router.push("/onboarding") }}
            />
          )}

          {perExam.map((e) => {
            const exam = exams.find((x) => x.id === e.examId);
            const examMocks = mockTests.filter((m) => m.examId === e.examId);

            return (
              <div key={e.examId} className="glass-card rounded-3xl p-6 space-y-5 shadow-lg border border-line/80">
                {/* Exam Title Header */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-ink">{e.examName}</h2>
                    <p className="text-xs font-medium text-inkmuted flex items-center gap-1 mt-0.5">
                      <Calendar size={13} className="text-brand" />
                      Target Date: {new Date(e.examDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <FeasibilityBadge level={e.feasibility.level} />
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5 bg-panel/70 p-4 rounded-2xl border border-white/10 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-ink">
                    <span className="flex items-center gap-1.5">
                      <Award size={14} className="text-emerald-400" /> Syllabus Covered
                    </span>
                    <span className="font-mono text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-300">{e.syllabusPercent}%</span>
                  </div>
                  <div className="h-3 rounded-full bg-[#0A0718] overflow-hidden border border-white/10 p-0.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500 shadow-md shadow-teal-500/20"
                      style={{ width: `${e.syllabusPercent}%` }}
                    />
                  </div>
                </div>

                {/* Metric Cards Grid */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/15 p-3.5 text-center shadow-md shadow-indigo-500/10">
                    <p className="font-mono text-xl font-bold text-indigo-200">{e.plannedHours}h</p>
                    <p className="text-[11px] font-bold text-indigo-300/80 uppercase tracking-wider mt-0.5">Planned Hours</p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-3.5 text-center shadow-md shadow-emerald-500/10">
                    <p className="font-mono text-xl font-bold text-emerald-300">{e.doneHours}h</p>
                    <p className="text-[11px] font-bold text-emerald-300/80 uppercase tracking-wider mt-0.5">Completed</p>
                  </div>
                  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/15 p-3.5 text-center shadow-md shadow-rose-500/10">
                    <p className="font-mono text-xl font-bold text-rose-300">{e.missedCount}</p>
                    <p className="text-[11px] font-bold text-rose-300/80 uppercase tracking-wider mt-0.5">Missed</p>
                  </div>
                </div>

                {/* Flagged Topics */}
                {e.topicBreakdown.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-inkmuted flex items-center gap-1.5">
                      <AlertTriangle size={13} className="text-feasyellow" /> Focus Recommendations
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {e.topicBreakdown.filter((t: any) => t.needsExtraFocus).length === 0 ? (
                        <p className="text-xs text-inkmuted font-medium">
                          No revision alerts — chapters are progressing at target confidence level.
                        </p>
                      ) : (
                        e.topicBreakdown
                          .filter((t: any) => t.needsExtraFocus)
                          .map((t: any) => (
                            <span key={t.chapter} className="inline-flex items-center gap-1 rounded-full border border-feasyellow/40 bg-feasyellow/10 px-3 py-1 text-xs font-semibold text-amber-800">
                              {t.chapter}
                            </span>
                          ))
                      )}
                    </div>
                  </div>
                )}

                {/* Syllabus Manager */}
                <SyllabusManager />

                {/* Mock Tests Section */}
                <div className="border-t border-line/80 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-inkmuted flex items-center gap-1.5">
                      <BarChart3 size={14} /> Mock Test History
                    </p>
                    <button
                      onClick={() => setOpenLogFor(openLogFor === e.examId ? null : e.examId)}
                      className="inline-flex items-center gap-1 rounded-xl bg-brandsoft px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand hover:text-white transition-all shadow-sm"
                    >
                      <Plus size={14} />
                      {openLogFor === e.examId ? "Close Form" : "Log Mock Score"}
                    </button>
                  </div>

                  {examMocks.length > 0 && (
                    <div className="flex flex-col gap-2">
                      {examMocks.slice(0, 4).map((m) => (
                        <div key={m.id} className="flex items-center justify-between rounded-xl border border-line bg-paper/60 px-3.5 py-2 text-xs">
                          <span className="font-semibold text-ink">
                            {m.name} · {new Date(m.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                          </span>
                          <span className="font-mono font-bold text-brand bg-brandsoft px-2 py-0.5 rounded">
                            {m.subjectScores
                              .map((s: any) => `${Math.round((s.obtained / s.max) * 100)}%`)
                              .join(" · ")}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {examMocks.length === 0 && openLogFor !== e.examId && (
                    <p className="text-xs text-inkmuted font-medium">
                      No mock scores logged yet. Mock performance directly updates chapter priorities.
                    </p>
                  )}

                  {openLogFor === e.examId && exam && (
                    <MockTestForm
                      examId={e.examId}
                      subjects={exam.subjects ?? []}
                      onLogged={() => {
                        setOpenLogFor(null);
                        load();
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}

function MockTestForm({
  examId,
  subjects,
  onLogged,
}: {
  examId: string;
  subjects: { id: string; name: string }[];
  onLogged: () => void;
}) {
  const [name, setName] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [scores, setScores] = useState<Record<string, { obtained: string; max: string }>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const subjectScores = subjects
      .map((s) => ({
        subjectId: s.id,
        obtained: Number(scores[s.id]?.obtained ?? 0),
        max: Number(scores[s.id]?.max ?? 0),
      }))
      .filter((s) => s.max > 0);

    if (!name.trim() || subjectScores.length === 0) {
      setError("Provide test name and valid scores for at least one subject.");
      return;
    }
    setSaving(true);
    try {
      await api.createMockTest({ examId, name, date, subjectScores });
      onLogged();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-brand/30 bg-panel p-4 space-y-3 shadow-md animate-slide-up">
      {error && <p className="text-xs font-semibold text-feasred bg-red-50 p-2 rounded-lg">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Test title (e.g., Grand Mock Test #1)"
          className="flex-1 min-w-[200px] rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-line px-3 py-2 font-mono text-sm outline-none focus:border-brand"
        />
      </div>
      <div className="space-y-2 pt-1">
        {subjects.map((s) => (
          <div key={s.id} className="flex items-center gap-2 text-sm">
            <span className="w-32 shrink-0 font-medium text-ink">{s.name}</span>
            <input
              type="number"
              min={0}
              placeholder="Obtained"
              value={scores[s.id]?.obtained ?? ""}
              onChange={(e) =>
                setScores((v) => ({ ...v, [s.id]: { ...v[s.id], obtained: e.target.value } }))
              }
              className="w-24 rounded-lg border border-line px-2.5 py-1.5 text-right font-mono text-xs outline-none focus:border-brand"
            />
            <span className="text-inkmuted font-bold">/</span>
            <input
              type="number"
              min={0}
              placeholder="Max"
              value={scores[s.id]?.max ?? ""}
              onChange={(e) =>
                setScores((v) => ({ ...v, [s.id]: { ...v[s.id], max: e.target.value } }))
              }
              className="w-24 rounded-lg border border-line px-2.5 py-1.5 text-right font-mono text-xs outline-none focus:border-brand"
            />
          </div>
        ))}
      </div>
      <button
        disabled={saving}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand py-2.5 text-sm font-semibold text-white shadow-md hover:bg-brand/90 transition-all disabled:opacity-50"
      >
        <CheckCircle2 size={16} />
        {saving ? "Recording..." : "Save Score Record"}
      </button>
    </form>
  );
}

