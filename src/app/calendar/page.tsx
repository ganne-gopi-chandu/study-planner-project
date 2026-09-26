"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TopNav } from "@/components/TopNav";
import { LoadingSkeleton, ErrorState } from "@/components/StateViews";
import { api } from "@/lib/apiClient";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Flame, Clock } from "lucide-react";

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}
function levelFor(planned: number, available: number) {
  const ratio = available > 0 ? planned / available : planned > 0 ? 2 : 0;
  if (planned === 0) return null;
  if (ratio <= 0.7) return "green";
  if (ratio <= 1.0) return "yellow";
  return "red";
}
const DOT: Record<string, string> = {
  green: "bg-feasgreen shadow-sm shadow-feasgreen/40",
  yellow: "bg-feasyellow shadow-sm shadow-feasyellow/40",
  red: "bg-feasred shadow-sm shadow-feasred/40",
};

export default function CalendarPage() {
  const router = useRouter();
  const [monthAnchor, setMonthAnchor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [tasks, setTasks] = useState<any[]>([]);
  const [availability, setAvailability] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  async function load() {
    setLoadError(null);
    try {
      const me = await api.me();
      if (!me.user) {
        router.replace("/onboarding");
        return;
      }
      const [{ tasks }, { availability }, { exams }] = await Promise.all([
        api.listTasks(),
        api.getAvailability(),
        api.listExams(),
      ]);
      setTasks(tasks);
      setAvailability(availability);
      setExams(exams);
    } catch (err: any) {
      setLoadError(err.message || "Couldn't load your calendar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const weeks = useMemo(() => {
    const year = monthAnchor.getFullYear();
    const month = monthAnchor.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const gridStart = new Date(firstOfMonth);
    gridStart.setDate(gridStart.getDate() - gridStart.getDay());

    const cells: Date[] = [];
    for (let i = 0; i < 42; i++) {
      cells.push(new Date(gridStart.getTime() + i * 86400000));
    }
    const rows: Date[][] = [];
    for (let i = 0; i < 6; i++) rows.push(cells.slice(i * 7, i * 7 + 7));
    return rows;
  }, [monthAnchor]);

  function dayInfo(d: Date) {
    const dayIso = iso(d);
    const dayTasks = tasks.filter((t) => t.scheduledDay === dayIso);
    const planned = dayTasks.reduce((s, t) => s + t.plannedDuration, 0);
    const avail = availability.find((a) => a.day === dayIso)?.freeHours ?? 3;
    return { dayTasks, planned, avail, level: levelFor(planned, avail) };
  }

  const examMarkers = exams.filter((e) => {
    const d = new Date(e.date);
    return d.getFullYear() === monthAnchor.getFullYear() && d.getMonth() === monthAnchor.getMonth();
  });

  if (loading) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-5xl px-5 py-8 pb-28 md:pb-10">
          <LoadingSkeleton rows={2} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-5xl px-5 py-8 pb-28 md:pb-10">
          <ErrorState message={loadError} onRetry={load} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <TopNav />
      <main className="mx-auto max-w-5xl px-5 py-8 pb-28 md:pb-10 space-y-6 animate-fade-in">
        {/* Top Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand flex items-center gap-1.5">
              <CalendarIcon size={14} /> Full Month Horizon
            </p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
              {monthAnchor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
            </h1>
          </div>

          <div className="flex items-center rounded-xl border border-line bg-panel p-1 shadow-sm">
            <button
              onClick={() => setMonthAnchor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              className="p-1.5 text-inkmuted hover:text-ink hover:bg-paper rounded-lg transition-all"
              title="Previous Month"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => {
                const d = new Date();
                d.setDate(1);
                setMonthAnchor(d);
              }}
              className="px-3 py-1 text-xs font-semibold text-ink hover:text-brand transition-colors"
            >
              Current Month
            </button>
            <button
              onClick={() => setMonthAnchor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              className="p-1.5 text-inkmuted hover:text-ink hover:bg-paper rounded-lg transition-all"
              title="Next Month"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Exam Badges */}
        {examMarkers.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {examMarkers.map((e) => (
              <span key={e.id} className="inline-flex items-center gap-1.5 rounded-full border border-feasred/30 bg-red-50/50 px-3 py-1 text-xs font-semibold text-feasred shadow-sm">
                <Flame size={13} className="animate-pulse" />
                {e.name} · {new Date(e.date).getDate()} {new Date(e.date).toLocaleDateString("en-IN", { month: "short" })}
              </span>
            ))}
          </div>
        )}

        {/* Days Header */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase tracking-wider text-inkmuted">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        {/* Grid */}
        <div className="flex flex-col gap-2">
          {weeks.map((row, ri) => (
            <div key={ri} className="grid grid-cols-7 gap-2">
              {row.map((d) => {
                const inMonth = d.getMonth() === monthAnchor.getMonth();
                const isToday = iso(d) === iso(new Date());
                const { dayTasks, planned, avail, level } = dayInfo(d);
                const isExamDay = exams.some((e) => e.date === iso(d));

                return (
                  <Link
                    key={iso(d)}
                    href={`/week?start=${iso(d)}`}
                    className={`flex min-h-[92px] flex-col justify-between rounded-2xl border p-2.5 transition-all hover:scale-[1.03] hover:shadow-md ${
                      inMonth ? "border-line/80 bg-panel" : "border-transparent bg-paper/40 opacity-40"
                    } ${isToday ? "border-brand ring-2 ring-brand/20 bg-brandsoft/20 shadow-sm" : ""} ${
                      isExamDay ? "border-feasred bg-red-50/30" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-mono text-xs font-bold ${isToday ? "text-brand" : "text-ink"}`}>
                        {d.getDate()}
                      </span>
                      {isExamDay && (
                        <span className="rounded-full bg-feasred px-1.5 py-0.5 text-[9px] font-bold text-white shadow-sm">
                          EXAM
                        </span>
                      )}
                    </div>

                    {dayTasks.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          {level && <span className={`h-2 w-2 rounded-full ${DOT[level]}`} />}
                          <span className="font-mono text-[11px] font-semibold text-ink">
                            {planned}h
                          </span>
                        </div>
                        <span className="text-[10px] text-inkmuted font-medium">
                          {dayTasks.length} session{dayTasks.length === 1 ? "" : "s"}
                        </span>
                      </div>
                    ) : (
                      inMonth && <span className="text-[10px] text-inkmuted/50 font-medium">Free</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        <p className="text-xs text-inkmuted flex items-center gap-1.5">
          <Clock size={13} className="text-brand" />
          Click any calendar cell to jump directly to that week's detailed Kanban timeline.
        </p>
      </main>
    </div>
  );
}

