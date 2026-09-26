"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TopNav } from "@/components/TopNav";
import { DayGauge } from "@/components/DayGauge";
import { ResolutionModal } from "@/components/ResolutionModal";
import { ScheduleExporter } from "@/components/ScheduleExporter";
import { LoadingSkeleton, ErrorState } from "@/components/StateViews";
import { subjectColor } from "@/lib/subjectColor";
import { api } from "@/lib/apiClient";
import { ChevronLeft, ChevronRight, Sparkles, Calendar, Lock, AlertCircle, GripVertical, Star } from "lucide-react";

const TYPE_LABEL: Record<string, string> = {
  LEARNING: "Learn",
  PRACTICE: "Practice",
  REVISION: "Revise",
  BUFFER: "Buffer",
};

function startOfWeek(d: Date) {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}
function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function WeekPage() {
  return (
    <Suspense fallback={null}>
      <WeekPageInner />
    </Suspense>
  );
}

function WeekPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [weekStart, setWeekStart] = useState(() => {
    const startParam = searchParams.get("start");
    return startOfWeek(startParam ? new Date(startParam + "T00:00:00.000Z") : new Date());
  });
  const [tasks, setTasks] = useState<any[]>([]);
  const [availability, setAvailability] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [pendingResolution, setPendingResolution] = useState<{
    taskId: string;
    targetDay: string;
    options: string[];
    reason: string;
  } | null>(null);

  async function load() {
    setLoadError(null);
    try {
      const me = await api.me();
      if (!me.user) {
        router.replace("/onboarding");
        return;
      }
      const [{ tasks }, { availability }] = await Promise.all([
        api.listTasks(),
        api.getAvailability(),
      ]);
      setTasks(tasks);
      setAvailability(availability);
    } catch (err: any) {
      setLoadError(err.message || "Couldn't load your week.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const days = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => new Date(weekStart.getTime() + i * 86400000)),
    [weekStart]
  );

  function tasksFor(dayIso: string) {
    return tasks.filter((t) => t.scheduledDay === dayIso);
  }
  function availabilityFor(dayIso: string) {
    return availability.find((a) => a.day === dayIso)?.freeHours ?? 3;
  }

  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  async function generate() {
    setGenerating(true);
    try {
      await api.generateWeek(iso(weekStart));
      await load();
    } finally {
      setGenerating(false);
    }
  }

  async function generateFullPlan() {
    setGeneratingPlan(true);
    setPlanNotice(null);
    try {
      const result = await api.generateFullPlan();
      setPlanNotice(
        `Optimized schedule generated for ${result.weeksGenerated} week${result.weeksGenerated === 1 ? "" : "s"} through your target exam date.`
      );
      await load();
    } finally {
      setGeneratingPlan(false);
    }
  }

  async function handleDrop(targetDay: string) {
    if (!dragTaskId) return;
    const taskId = dragTaskId;
    setDragTaskId(null);
    const res = await api.dragTask(taskId, targetDay);
    if (res.moved) {
      load();
      return;
    }
    const reasons: string[] = [];
    if (res.check.overloaded) reasons.push("target day exceeds available study hours");
    if (!res.check.examStillAchievable) reasons.push("exam preparation target falls behind");
    if (res.check.cutsIntoRestTime) reasons.push("reduces rest/sleep window below recommended minimum");
    setPendingResolution({
      taskId,
      targetDay,
      options: res.options,
      reason: `Moving this session here conflicts because ${reasons.join(" and ")}.`,
    });
  }

  async function chooseResolution(choice: string) {
    if (!pendingResolution) return;
    await api.resolveTask(pendingResolution.taskId, pendingResolution.targetDay, choice);
    setPendingResolution(null);
    load();
  }

  async function unlockTask(taskId: string) {
    await api.patchTask(taskId, { unlock: true });
    load();
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-7xl px-5 py-8 pb-28 md:pb-10">
          <LoadingSkeleton rows={3} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-7xl px-5 py-8 pb-28 md:pb-10">
          <ErrorState message={loadError} onRetry={load} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <TopNav />
      <main className="mx-auto max-w-7xl px-5 py-8 pb-28 md:pb-10 space-y-6 animate-fade-in">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand flex items-center gap-1.5">
              <Calendar size={14} />
              {days[0].toLocaleDateString("en-IN", { day: "numeric", month: "short" })} –{" "}
              {days[6].toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink">Weekly Timeline</h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <ScheduleExporter />
            <div className="flex items-center rounded-xl border border-line bg-panel p-1 shadow-sm">
              <button
                onClick={() => setWeekStart((d) => new Date(d.getTime() - 7 * 86400000))}
                className="p-1.5 text-inkmuted hover:text-ink hover:bg-paper rounded-lg transition-all"
                title="Previous Week"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => setWeekStart(startOfWeek(new Date()))}
                className="px-3 py-1 text-xs font-semibold text-ink hover:text-brand transition-colors"
              >
                This Week
              </button>
              <button
                onClick={() => setWeekStart((d) => new Date(d.getTime() + 7 * 86400000))}
                className="p-1.5 text-inkmuted hover:text-ink hover:bg-paper rounded-lg transition-all"
                title="Next Week"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <button
              onClick={generate}
              disabled={generating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white shadow-md shadow-brand/20 transition-all hover:bg-brand/90 disabled:opacity-50"
            >
              <Sparkles size={14} />
              {generating ? "Building..." : "Auto-Fill Week"}
            </button>

            <button
              onClick={generateFullPlan}
              disabled={generatingPlan}
              className="inline-flex items-center gap-1.5 rounded-xl border border-brand/30 bg-brandsoft/40 px-4 py-2 text-xs font-semibold text-brand transition-all hover:bg-brand hover:text-white disabled:opacity-50"
            >
              {generatingPlan ? "Planning Horizon..." : "Plan to Exam Date"}
            </button>
          </div>
        </div>

        {planNotice && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-brand/20 bg-brandsoft/40 p-4 text-xs font-medium text-ink shadow-sm animate-slide-up">
            <Sparkles size={16} className="text-brand shrink-0" />
            <span>{planNotice}</span>
          </div>
        )}

        {/* 7-Day Kanban Columns Grid */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
          {days.map((d) => {
            const dayIso = iso(d);
            const dayTasks = tasksFor(dayIso);
            const avail = availabilityFor(dayIso);
            const planned = dayTasks.reduce((s, t) => s + t.plannedDuration, 0);
            const overloaded = planned > avail;
            const isToday = dayIso === new Date().toISOString().slice(0, 10);

            return (
              <div
                key={dayIso}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(dayIso)}
                className={`flex min-h-[260px] flex-col gap-2.5 rounded-2xl border p-3.5 transition-all ${
                  isToday
                    ? "border-brand/40 bg-gradient-to-b from-brandsoft/20 to-panel shadow-md shadow-brand/5"
                    : overloaded
                    ? "border-feasred/30 bg-red-50/30"
                    : "border-line/80 bg-panel/90 hover:border-line"
                }`}
              >
                <div className="flex items-center justify-between pb-1 border-b border-line/60">
                  <div>
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${isToday ? "text-brand" : "text-inkmuted"}`}>
                      {d.toLocaleDateString("en-IN", { weekday: "short" })}
                    </span>
                    <p className={`font-mono text-sm font-semibold ${isToday ? "text-brand" : "text-ink"}`}>
                      {d.getDate()} {d.toLocaleDateString("en-IN", { month: "short" })}
                    </p>
                  </div>
                  <DayGauge plannedHours={planned} availableHours={avail} height={36} />
                </div>

                {overloaded && (
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-feasred bg-feasred/10 px-2 py-1 rounded-lg">
                    <AlertCircle size={12} />
                    <span>+{(planned - avail).toFixed(1)}h over limit</span>
                  </div>
                )}

                <div className="flex flex-1 flex-col gap-2 pt-1">
                  {dayTasks.map((t) => {
                    const sc = subjectColor(t.subjectName);
                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDragTaskId(t.id)}
                        style={{ borderLeftColor: sc.raw }}
                        className={`group relative cursor-grab rounded-xl border-l-4 border-line bg-paper/70 p-2.5 shadow-sm transition-all hover:scale-[1.02] hover:shadow-md ${
                          t.status === "DONE" ? "opacity-40 grayscale" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-semibold text-ink text-xs line-clamp-2 leading-tight flex items-center gap-1">
                            {(t.importanceWeight >= 1.2 || t.weaknessFactor >= 1.3) && (
                              <Star size={11} className="shrink-0 fill-amber-400 text-amber-400" />
                            )}
                            {t.topicChapter}
                          </span>
                          {t.isManuallyEdited && (
                            <button
                              onClick={() => unlockTask(t.id)}
                              className="shrink-0 text-inkmuted hover:text-brand"
                              title="Locked by manual move — click to auto-rebalance"
                            >
                              <Lock size={12} />
                            </button>
                          )}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-inkmuted">
                          <span className={`font-semibold ${sc.text}`}>{t.subjectName}</span>
                          <span className="font-mono bg-panel px-1.5 py-0.5 rounded border border-line">
                            {TYPE_LABEL[t.taskType]} · {t.plannedDuration}h
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {dayTasks.length === 0 && (
                    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line/60 p-3 text-center">
                      <span className="text-[11px] text-inkmuted/60 font-medium">Free Day</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-inkmuted flex items-center gap-1.5">
          <GripVertical size={14} className="text-brand" />
          Drag and drop study tasks across days. The planning engine automatically re-calculates workload indices and handles conflicts.
        </p>
      </main>

      {pendingResolution && (
        <ResolutionModal
          reason={pendingResolution.reason}
          options={pendingResolution.options}
          onChoose={chooseResolution}
          onClose={() => setPendingResolution(null)}
        />
      )}
    </div>
  );
}

