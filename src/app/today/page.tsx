"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TopNav } from "@/components/TopNav";
import { FeasibilityBadge } from "@/components/FeasibilityBadge";
import { QuizModal } from "@/components/QuizModal";
import { FocusTimer } from "@/components/FocusTimer";
import { QuickSessionModal } from "@/components/QuickSessionModal";
import { PostponeModal } from "@/components/PostponeModal";
import { LoadingSkeleton, EmptyState, ErrorState } from "@/components/StateViews";
import { api } from "@/lib/apiClient";
import { CheckCircle2, Clock, Calendar, ArrowRight, Sparkles, BookOpen, Layers, Forward, Check, Plus, Star, Flame } from "lucide-react";

const TYPE_LABEL: Record<string, string> = {
  LEARNING: "Learn New Concept",
  PRACTICE: "Solve Practice Problems",
  REVISION: "Revise Chapter",
  BUFFER: "Buffer / Catch-up",
};

const TYPE_BADGE_STYLE: Record<string, string> = {
  LEARNING: "bg-purple-500/30 text-purple-200 border-purple-400/50 shadow-sm shadow-purple-500/20",
  PRACTICE: "bg-cyan-500/30 text-cyan-200 border-cyan-400/50 shadow-sm shadow-cyan-500/20",
  REVISION: "bg-amber-500/30 text-amber-200 border-amber-400/50 shadow-sm shadow-amber-500/20",
  BUFFER: "bg-rose-500/30 text-rose-200 border-rose-400/50 shadow-sm shadow-rose-500/20",
};

const TYPE_CARD_GRADIENT: Record<string, string> = {
  LEARNING: "bg-gradient-to-br from-violet-900/90 via-purple-900/80 to-indigo-950/90 border border-violet-500/40 shadow-2xl shadow-violet-500/25",
  PRACTICE: "bg-gradient-to-br from-teal-900/90 via-cyan-900/80 to-blue-950/90 border border-cyan-500/40 shadow-2xl shadow-cyan-500/25",
  REVISION: "bg-gradient-to-br from-amber-900/90 via-orange-900/80 to-rose-950/90 border border-amber-500/40 shadow-2xl shadow-amber-500/25",
  BUFFER: "bg-gradient-to-br from-rose-900/90 via-pink-900/80 to-purple-950/90 border border-rose-500/40 shadow-2xl shadow-rose-500/25",
};

export default function TodayPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [feasibility, setFeasibility] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeDurationFor, setActiveDurationFor] = useState<string | null>(null);
  const [durationInput, setDurationInput] = useState("");
  const [showQuickSession, setShowQuickSession] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [postponeTask, setPostponeTask] = useState<any | null>(null);
  const [quizState, setQuizState] = useState<{
    taskId: string;
    chapter: string;
    actualDuration: number;
    questions: any[];
  } | null>(null);
  const [quizLoading, setQuizLoading] = useState(false);

  async function load() {
    setLoadError(null);
    try {
      const me = await api.me();
      if (!me.user) {
        router.replace("/onboarding");
        return;
      }
      setStats(me.stats ?? null);
      const [{ tasks }, { perExam }] = await Promise.all([api.listTasks(), api.progress()]);
      setTasks(tasks);
      setFeasibility(perExam);
    } catch (err: any) {
      setLoadError(err.message || "Couldn't load today's plan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const todayTasks = tasks
    .filter((t) => t.scheduledDay === today)
    .sort((a, b) => (a.status === "DONE" ? 1 : 0) - (b.status === "DONE" ? 1 : 0));
  const currentTask = todayTasks.find((t) => t.status === "PENDING" || t.status === "IN_PROGRESS");
  const nextTask = todayTasks.find((t) => t !== currentTask && t.status !== "DONE");
  const worst = feasibility.reduce(
    (worstAcc: any, f: any) =>
      !worstAcc || rank(f.feasibility.level) > rank(worstAcc.feasibility.level) ? f : worstAcc,
    null
  );

  async function startCompletion(task: any, actual: number) {
    setNotice(null);
    setQuizLoading(true);
    try {
      const res = await api.generateQuiz(task.id);
      setQuizState({ taskId: task.id, chapter: task.topicChapter, actualDuration: actual, questions: res.questions ?? [] });
    } catch {
      setQuizState({ taskId: task.id, chapter: task.topicChapter, actualDuration: actual, questions: [] });
    } finally {
      setQuizLoading(false);
    }
  }

  async function finishCompletion(quizScore: number, confidence: number) {
    if (!quizState) return;
    const result = await api.completeTask(quizState.taskId, quizState.actualDuration, { quizScore, confidence });
    if (result.requiresPrompt) {
      setNotice("That ran over available hours — future days are tight. Check Week view to re-balance.");
    } else if (result.autoRescheduled?.length) {
      setNotice("Smart auto-balance active: future study sessions were re-allocated for optimal focus.");
    } else if (result.spacedRevision) {
      setNotice(`Spaced revision scheduled for ${result.spacedRevision.scheduledDay} to lock in memory.`);
    }
    setQuizState(null);
    setActiveDurationFor(null);
    setDurationInput("");
    load();
  }

  async function missCurrent(taskId: string) {
    await api.missTask(taskId);
    setNotice("Topic rescheduled — the planner redistributed these hours into lighter upcoming days.");
    load();
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-3xl px-5 py-8 pb-28 md:pb-10">
          <LoadingSkeleton rows={2} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-3xl px-5 py-8 pb-28 md:pb-10">
          <ErrorState message={loadError} onRetry={load} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <TopNav />
      <main className="mx-auto max-w-3xl px-5 py-8 pb-28 md:pb-10 space-y-7 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-purple-300">
              {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white">Focus Dashboard</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowQuickSession(true)}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-purple-500/40 bg-purple-600/30 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-purple-500/20 hover:bg-purple-600 transition-all"
            >
              <Plus size={15} /> Add Session
            </button>
            {worst && <FeasibilityBadge level={worst.feasibility.level} />}
          </div>
        </div>

        {/* Gamification & Streaks Summary Card */}
        {stats && (
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/15 bg-[#171233]/80 p-4 backdrop-blur-md shadow-lg">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 font-bold border border-amber-400/30">
                <Flame size={20} className="fill-amber-400 text-amber-400" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-200/70 uppercase tracking-wider">Streak</p>
                <p className="text-base font-extrabold text-white">{stats.streakDays} Days</p>
              </div>
            </div>

            <div className="flex items-center gap-3 border-x border-white/10 px-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300 font-bold border border-teal-400/30">
                <CheckCircle2 size={20} className="text-teal-400" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-200/70 uppercase tracking-wider">Completed</p>
                <p className="text-base font-extrabold text-white">{stats.completedTasksCount} Tasks</p>
              </div>
            </div>

            <div className="flex items-center gap-3 pl-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300 font-bold border border-purple-400/30">
                <Clock size={20} className="text-purple-400" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-200/70 uppercase tracking-wider">Hours</p>
                <p className="text-base font-extrabold text-white">{stats.totalHoursStudied} hrs</p>
              </div>
            </div>
          </div>
        )}

        {/* Unlocked Badges Bar */}
        {stats?.badges && stats.badges.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <span className="text-xs font-bold text-purple-300/80 shrink-0 uppercase tracking-wider">Badges:</span>
            {stats.badges.map((b: any) => (
              <span
                key={b.id}
                title={b.desc}
                className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/30 bg-purple-900/40 px-3 py-1 text-xs font-semibold text-purple-200 shadow-sm shrink-0"
              >
                <span>{b.icon}</span> {b.title}
              </span>
            ))}
          </div>
        )}

        {notice && (
          <div className="flex items-center gap-3 rounded-2xl border border-brand/20 bg-brandsoft/50 p-4 text-sm text-ink shadow-sm animate-slide-up">
            <Sparkles size={18} className="text-brand shrink-0" />
            <span className="font-medium">{notice}</span>
          </div>
        )}

        {/* Planning horizon check */}
        {feasibility.length > 0 && (() => {
          const furthestTaskDay = tasks.reduce(
            (max, t) => (t.scheduledDay > max ? t.scheduledDay : max),
            ""
          );
          const daysAhead = furthestTaskDay
            ? Math.ceil((new Date(furthestTaskDay).getTime() - Date.now()) / 86400000)
            : 0;
          if (daysAhead > 10) return null;
          return (
            <div className="flex items-center justify-between rounded-2xl border border-line bg-panel p-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <Calendar size={18} className="text-teal" />
                <p className="text-sm font-medium text-inkmuted">
                  Planned ahead: <span className="font-semibold text-ink">{Math.max(daysAhead, 1)} day{daysAhead === 1 ? "" : "s"}</span>
                </p>
              </div>
              <button
                onClick={() => router.push("/week")}
                className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
              >
                Plan full month <ArrowRight size={13} />
              </button>
            </div>
          );
        })()}

        {/* Primary Hero Task Section */}
        <section>
          {currentTask ? (
            <div className={`${TYPE_CARD_GRADIENT[currentTask.taskType] || "hero-gradient"} relative overflow-hidden rounded-3xl p-7 text-white transition-all space-y-5`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`chip border backdrop-blur-md ${TYPE_BADGE_STYLE[currentTask.taskType] || "bg-white/20 text-white"}`}>
                    <BookOpen size={12} />
                    {TYPE_LABEL[currentTask.taskType]}
                  </span>
                  {(currentTask.importanceWeight >= 1.2 || currentTask.weaknessFactor >= 1.3) && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 bg-amber-500/30 border border-amber-400/50 px-2.5 py-0.5 rounded-full shadow-md backdrop-blur-md">
                      <Star size={12} className="fill-amber-300 text-amber-300" /> Must Cover First
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold bg-black/20 backdrop-blur-md px-3 py-1 rounded-full text-white/90">
                  <Clock size={13} /> {currentTask.plannedDuration} hrs
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">{currentTask.topicChapter}</h2>
                <p className="text-sm text-white/80 font-medium">
                  {currentTask.subjectName} · {currentTask.examName || "Target Exam"}
                  {currentTask.isManuallyEdited && " (Custom Scheduled)"}
                </p>
              </div>

              {/* Integrated Focus Timer */}
              <FocusTimer
                plannedDurationHours={currentTask.plannedDuration}
                onTimeUpdate={(hours) => setDurationInput(String(hours))}
              />

              {activeDurationFor === currentTask.id ? (
                <div className="flex items-center gap-2 bg-black/20 p-3 rounded-2xl backdrop-blur-md animate-slide-up">
                  <input
                    autoFocus
                    type="number"
                    step={0.25}
                    min={0}
                    value={durationInput}
                    onChange={(e) => setDurationInput(e.target.value)}
                    placeholder="Actual hours spent"
                    className="w-36 rounded-xl border border-white/30 bg-white/10 px-3 py-2 font-mono text-sm text-white placeholder-white/60 outline-none focus:border-white"
                  />
                  <button
                    onClick={() => startCompletion(currentTask, Number(durationInput) || currentTask.plannedDuration)}
                    disabled={quizLoading}
                    className="flex-1 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-purple-900 shadow-md hover:bg-white/90 disabled:opacity-50 transition-all"
                  >
                    {quizLoading ? "Generating Check..." : "Save & Verify"}
                  </button>
                  <button
                    onClick={() => setActiveDurationFor(null)}
                    className="px-3 py-2 text-xs font-semibold text-white/80 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      setActiveDurationFor(currentTask.id);
                      if (!durationInput) setDurationInput(String(currentTask.plannedDuration));
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-purple-900 shadow-lg shadow-black/10 hover:bg-white/95 hover:scale-105 active:scale-95 transition-all"
                  >
                    <CheckCircle2 size={16} /> Mark Completed
                  </button>
                  <button
                    onClick={() => setPostponeTask(currentTask)}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-white/30 bg-white/10 px-4 py-3 text-sm font-medium text-white/90 hover:border-white hover:bg-white/20 transition-all"
                  >
                    <Forward size={15} /> Postpone Task
                  </button>
                </div>
              )}

              <p className="mt-5 text-xs text-white/70 flex items-center gap-1.5">
                <Sparkles size={13} className="shrink-0" />
                Skipping this topic will auto-distribute hours to your least-loaded upcoming day.
              </p>
            </div>
          ) : feasibility.length === 0 ? (
            <EmptyState
              title="No Target Exam Configured"
              body="Create your exam schedule or choose a preset (JEE, NEET, CBSE) to get an optimized study plan."
              action={{ label: "Set up an Exam", onClick: () => router.push("/onboarding") }}
            />
          ) : (
            <EmptyState
              title="All Tasks Completed Today!"
              body="Great effort! You've finished your scheduled workload for today. Explore your upcoming week or take rest."
              action={{ label: "View Week Plan", onClick: () => router.push("/week") }}
            />
          )}
        </section>

        {/* What's Next Section */}
        {nextTask && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-inkmuted flex items-center gap-1.5">
              <Layers size={14} /> Upcoming Next
            </h3>
            <div className="glass-card flex items-center justify-between rounded-2xl p-4">
              <div className="space-y-0.5">
                <p className="font-semibold text-ink text-base">{nextTask.topicChapter}</p>
                <p className="text-xs text-inkmuted font-medium">
                  {TYPE_LABEL[nextTask.taskType]} · {nextTask.plannedDuration}h planned
                </p>
              </div>
              <span className="chip bg-brandsoft text-brand font-semibold text-[10px]">
                UP NEXT
              </span>
            </div>
          </section>
        )}

        {/* Completed Today Section */}
        {todayTasks.filter((t) => t.status === "DONE").length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-feasgreen flex items-center gap-1.5">
              <CheckCircle2 size={14} /> Completed Today ({todayTasks.filter((t) => t.status === "DONE").length})
            </h3>
            <div className="flex flex-col gap-2">
              {todayTasks
                .filter((t) => t.status === "DONE")
                .map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between rounded-2xl border border-feasgreen/20 bg-feasgreen/5 px-4 py-3 text-sm shadow-sm"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-feasgreen text-white">
                        <Check size={14} strokeWidth={3} />
                      </div>
                      <span className="font-semibold text-ink">{t.topicChapter}</span>
                    </div>
                    <span className="text-xs font-semibold text-feasgreen bg-feasgreen/10 px-2.5 py-1 rounded-full">
                      {TYPE_LABEL[t.taskType]}
                    </span>
                  </div>
                ))}
            </div>
          </section>
        )}
      </main>

      {quizState && (
        <QuizModal
          chapter={quizState.chapter}
          questions={quizState.questions}
          onSubmit={(quizScore, confidence) => finishCompletion(quizScore, confidence)}
          onSkip={(confidence) => finishCompletion(confidence, confidence)}
        />
      )}

      {showQuickSession && (
        <QuickSessionModal
          onClose={() => setShowQuickSession(false)}
          onSuccess={load}
        />
      )}

      {postponeTask && (
        <PostponeModal
          taskTitle={postponeTask.topicChapter}
          onClose={() => setPostponeTask(null)}
          onConfirm={async (targetDate) => {
            await api.dragTask(postponeTask.id, targetDate);
            setNotice(
              `Study session postponed to ${new Date(targetDate).toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
              })}.`
            );
            setPostponeTask(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function rank(level: string) {
  return level === "red" ? 2 : level === "yellow" ? 1 : 0;
}
