"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { api } from "@/lib/apiClient";
import { feasibility } from "@/lib/planningEngine";

interface TopicDraft {
  chapter: string;
  baselineEstimatedHours: number;
  importanceWeight: number;
}
interface SubjectDraft {
  name: string;
  weightage: number;
  topics: TopicDraft[];
}

export default function ReviewPage() {
  const router = useRouter();
  const [examName, setExamName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examType, setExamType] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<SubjectDraft[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [usedAi, setUsedAi] = useState(false);
  const [freeHours, setFreeHours] = useState(3);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [buildStage, setBuildStage] = useState(0);

  const BUILD_STAGES = [
    "Saving your subjects…",
    "Setting up your availability…",
    "Scheduling the weeks ahead…",
    "This can take a minute for a full syllabus — still working…",
    "Almost there…",
  ];

  useEffect(() => {
    if (!loading) return;
    setBuildStage(0);
    const interval = setInterval(() => {
      setBuildStage((s) => Math.min(s + 1, BUILD_STAGES.length - 1));
    }, 4000);
    return () => clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    const raw = sessionStorage.getItem("sp_onboarding_draft");
    if (!raw) {
      router.replace("/onboarding");
      return;
    }
    const parsed = JSON.parse(raw);
    setExamName(parsed.examName);
    setExamDate(parsed.examDate);
    setExamType(parsed.examType ?? null);
    setNotice(parsed.notice);
    setUsedAi(parsed.draft?.usedAi ?? false);
    const subs: SubjectDraft[] = (parsed.draft?.subjects ?? []).map((s: any) => ({
      name: s.name || "",
      weightage: s.weightage ?? 1.0,
      topics: (s.topics ?? []).map((t: any) => ({
        chapter: t.chapter || "",
        baselineEstimatedHours: t.baselineEstimatedHours ?? 2,
        importanceWeight: t.weightage ? Math.max(0.5, t.weightage / 20) : 1,
      })),
    }));
    setSubjects(
      subs.length > 0
        ? subs
        : [{ name: "", weightage: 1.0, topics: [{ chapter: "", baselineEstimatedHours: 2, importanceWeight: 1 }] }]
    );
  }, [router]);

  function updateSubjectName(i: number, name: string) {
    setSubjects((s) => s.map((subj, idx) => (idx === i ? { ...subj, name } : subj)));
  }
  function updateTopic(si: number, ti: number, patch: Partial<TopicDraft>) {
    setSubjects((s) =>
      s.map((subj, idx) =>
        idx !== si
          ? subj
          : { ...subj, topics: subj.topics.map((t, tidx) => (tidx === ti ? { ...t, ...patch } : t)) }
      )
    );
  }
  // A starred chapter gets a higher importanceWeight, which feeds directly
  // into the planning engine's priority calculation (Step 3) — so marking
  // a chapter important actually moves it earlier in the schedule, not
  // just a visual label.
  const IMPORTANT_WEIGHT = 1.5;
  const isImportant = (t: TopicDraft) => t.importanceWeight >= 1.4;
  function toggleImportant(si: number, ti: number) {
    const current = subjects[si].topics[ti];
    updateTopic(si, ti, { importanceWeight: isImportant(current) ? 1 : IMPORTANT_WEIGHT });
  }
  function addTopic(si: number) {
    setSubjects((s) =>
      s.map((subj, idx) =>
        idx !== si
          ? subj
          : { ...subj, topics: [...subj.topics, { chapter: "", baselineEstimatedHours: 2, importanceWeight: 1 }] }
      )
    );
  }
  function removeTopic(si: number, ti: number) {
    setSubjects((s) =>
      s.map((subj, idx) =>
        idx !== si ? subj : { ...subj, topics: subj.topics.filter((_, tidx) => tidx !== ti) }
      )
    );
  }
  function addSubject() {
    setSubjects((s) => [...s, { name: "", weightage: 1.0, topics: [{ chapter: "", baselineEstimatedHours: 2, importanceWeight: 1 }] }]);
  }
  function removeSubject(si: number) {
    setSubjects((s) => s.filter((_, idx) => idx !== si));
  }

  const summary = useMemo(() => {
    const cleanSubjects = subjects
      .map((s) => ({ ...s, topics: s.topics.filter((t) => t.chapter.trim()) }))
      .filter((s) => s.name.trim() && s.topics.length > 0);
    const allTopics = cleanSubjects.flatMap((s) => s.topics);
    const totalHours = allTopics.reduce((sum, t) => sum + t.baselineEstimatedHours * t.importanceWeight, 0);
    const importantCount = allTopics.filter(isImportant).length;

    const today = new Date();
    const exam = examDate ? new Date(examDate) : null;
    const daysUntilExam = exam ? Math.max(1, Math.ceil((exam.getTime() - today.getTime()) / 86400000)) : 0;
    const availableHours = freeHours * daysUntilExam;

    const result = daysUntilExam > 0 ? feasibility(totalHours, availableHours) : null;

    return {
      subjectCount: cleanSubjects.length,
      chapterCount: allTopics.length,
      importantCount,
      totalHours: Math.round(totalHours * 10) / 10,
      daysUntilExam,
      availableHours: Math.round(availableHours),
      feasibilityLevel: result?.level ?? null,
    };
  }, [subjects, examDate, freeHours]);

  async function finalize() {
    setError(null);
    const cleanSubjects = subjects
      .map((s) => ({ ...s, topics: s.topics.filter((t) => t.chapter.trim()) }))
      .filter((s) => s.name.trim() && s.topics.length > 0);

    if (!cleanSubjects.length) {
      setError("Add at least one subject with one chapter before continuing");
      return;
    }

    setLoading(true);
    try {
      await api.createExam({
        name: examName,
        date: examDate,
        examType,
        subjects: cleanSubjects.map((s) => ({
          name: s.name,
          weightage: s.weightage,
          topics: s.topics.map((t) => ({
            chapter: t.chapter,
            baselineEstimatedHours: t.baselineEstimatedHours,
            importanceWeight: t.importanceWeight,
          })),
        })),
      });

      const entries = Array.from({ length: 60 }).map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return { day: d.toISOString().slice(0, 10), freeHours, sleepHours: 8, collegeHours: 0, commuteHours: 0 };
      });
      await api.setAvailability(entries);

      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      // Onboarding only builds THIS week — fast, so first-time setup never
      // waits on the full multi-month plan. The Week screen has a
      // dedicated "Plan to exam date" button for that, run deliberately
      // once the account exists, not blocking onboarding.
      await api.generateWeek(weekStart.toISOString().slice(0, 10));

      sessionStorage.removeItem("sp_onboarding_draft");
      router.push("/today");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <p className="chip w-fit bg-goldsoft text-gold">Review before it's final</p>
      <h1 className="mt-3 font-display text-3xl italic text-ink">Confirm your syllabus</h1>
      <p className="mt-2 text-sm text-inkmuted">
        {usedAi
          ? "This is a first pass from your upload — nothing is saved until you confirm it below."
          : "Type in your subjects and chapters. You can always add more later."}
      </p>
      {notice && (
        <p className="mt-3 rounded-card bg-goldsoft/60 px-4 py-2 text-sm text-ink">{notice}</p>
      )}
      {error && <p className="mt-3 rounded-card bg-feasred/10 px-4 py-2 text-sm text-feasred">{error}</p>}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-inkmuted">
        <Star size={13} className="text-gold" fill="currentColor" />
        Tap the star next to a chapter to mark it important — starred chapters get scheduled earlier.
      </p>

      <div className="mt-6 flex flex-col gap-5">
        {subjects.map((subj, si) => (
          <div key={si} className="rounded-card border border-line bg-panel p-4 shadow-card">
            <div className="flex items-center gap-2">
              <input
                value={subj.name}
                onChange={(e) => updateSubjectName(si, e.target.value)}
                placeholder="Subject name"
                className="flex-1 border-b border-line bg-transparent pb-1 font-display text-lg italic outline-none focus:border-ink"
              />
              <button onClick={() => removeSubject(si)} className="text-xs text-inkmuted hover:text-feasred">
                Remove
              </button>
            </div>

            <div className="mt-3 flex flex-col gap-2">
              {subj.topics.map((t, ti) => (
                <div key={ti} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleImportant(si, ti)}
                    title={isImportant(t) ? "Marked important — click to unmark" : "Mark this chapter important"}
                    className="shrink-0 text-gold transition hover:scale-110"
                  >
                    <Star size={18} fill={isImportant(t) ? "currentColor" : "none"} strokeWidth={2} />
                  </button>
                  <input
                    value={t.chapter}
                    onChange={(e) => updateTopic(si, ti, { chapter: e.target.value })}
                    placeholder="Chapter"
                    className="flex-1 rounded-md border border-line px-3 py-1.5 text-sm outline-none focus:border-ink"
                  />
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={t.baselineEstimatedHours}
                    onChange={(e) =>
                      updateTopic(si, ti, { baselineEstimatedHours: Number(e.target.value) })
                    }
                    className="w-20 rounded-md border border-line px-2 py-1.5 text-right font-mono text-sm outline-none focus:border-ink"
                    title="Estimated hours"
                  />
                  <span className="text-xs text-inkmuted">hrs</span>
                  <button
                    onClick={() => removeTopic(si, ti)}
                    className="text-xs text-inkmuted hover:text-feasred"
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                onClick={() => addTopic(si)}
                className="w-fit text-xs font-medium text-teal hover:underline"
              >
                + Add chapter
              </button>
            </div>
          </div>
        ))}
        <button
          onClick={addSubject}
          className="w-fit rounded-card border border-dashed border-line px-4 py-2 text-sm font-medium text-inkmuted hover:border-ink hover:text-ink"
        >
          + Add subject
        </button>
      </div>

      {/* Strategy Mode Picker (Learning & Revision 2 Ways) */}
      <div className="mt-8 rounded-card border border-line bg-panel p-5 shadow-card space-y-3">
        <label className="text-sm font-bold text-ink flex items-center gap-2">
          Select Study Strategy Mode (2 Ways to Schedule):
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setExamType("LEARN_SEQUENTIAL")}
            className={`rounded-2xl p-4 border text-left transition-all space-y-1 ${
              examType !== "REVISION_HIGH_YIELD"
                ? "bg-purple-600 border-purple-400 text-white shadow-md"
                : "bg-paper border-line text-inkmuted hover:border-brand"
            }`}
          >
            <div className="font-bold text-xs flex items-center gap-1.5">
              🟢 Order-Wise Learn Daily
            </div>
            <p className="text-[11px] opacity-80 leading-relaxed">
              Schedules chapters sequentially order-wise daily with star marks on important chapters.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setExamType("REVISION_HIGH_YIELD")}
            className={`rounded-2xl p-4 border text-left transition-all space-y-1 ${
              examType === "REVISION_HIGH_YIELD"
                ? "bg-purple-600 border-purple-400 text-white shadow-md"
                : "bg-paper border-line text-inkmuted hover:border-brand"
            }`}
          >
            <div className="font-bold text-xs flex items-center gap-1.5">
              ⚡ High-Yield Focus First
            </div>
            <p className="text-[11px] opacity-80 leading-relaxed">
              Prioritizes high-weightage & weak chapters first based on urgency timeline.
            </p>
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-card border border-line bg-panel p-4 shadow-card">
        <label className="text-sm font-medium text-inkmuted">
          Roughly how many free hours can you study per day?
        </label>
        <input
          type="number"
          min={0.5}
          step={0.5}
          value={freeHours}
          onChange={(e) => setFreeHours(Number(e.target.value))}
          className="mt-2 w-24 rounded-md border border-line px-3 py-1.5 font-mono text-sm outline-none focus:border-ink"
        />
        <p className="mt-1 text-xs text-inkmuted">
          You can fine-tune this per day later — this just gets the first week's plan started.
        </p>
      </div>

      <div className="mt-6 rounded-card border border-line bg-panel p-5 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-wide text-inkmuted">Review before you build</p>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md bg-paper px-3 py-3 text-center">
            <p className="font-mono text-lg text-ink">{summary.subjectCount}</p>
            <p className="text-[11px] text-inkmuted">Subjects</p>
          </div>
          <div className="rounded-md bg-paper px-3 py-3 text-center">
            <p className="font-mono text-lg text-ink">{summary.chapterCount}</p>
            <p className="text-[11px] text-inkmuted">Chapters</p>
          </div>
          <div className="rounded-md bg-paper px-3 py-3 text-center">
            <p className="flex items-center justify-center gap-1 font-mono text-lg text-ink">
              {summary.importantCount}
              {summary.importantCount > 0 && <Star size={13} className="text-gold" fill="currentColor" />}
            </p>
            <p className="text-[11px] text-inkmuted">Marked important</p>
          </div>
          <div className="rounded-md bg-paper px-3 py-3 text-center">
            <p className="font-mono text-lg text-ink">{summary.totalHours}h</p>
            <p className="text-[11px] text-inkmuted">Estimated total</p>
          </div>
        </div>

        {summary.daysUntilExam > 0 && (
          <div className="mt-4 border-t border-line pt-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-inkmuted">
                {summary.daysUntilExam} days to your exam × {freeHours}h/day ={" "}
                <span className="font-mono text-ink">{summary.availableHours}h available</span>
              </span>
              {summary.feasibilityLevel && (
                <span
                  className={`chip ${
                    summary.feasibilityLevel === "green"
                      ? "bg-feasgreen/10 text-feasgreen"
                      : summary.feasibilityLevel === "yellow"
                      ? "bg-feasyellow/10 text-feasyellow"
                      : "bg-feasred/10 text-feasred"
                  }`}
                >
                  {summary.feasibilityLevel === "green"
                    ? "Comfortable"
                    : summary.feasibilityLevel === "yellow"
                    ? "Tight but doable"
                    : "Not enough time at this pace"}
                </span>
              )}
            </div>
            {summary.feasibilityLevel === "red" && (
              <p className="mt-2 text-xs text-inkmuted">
                This is just a rough first look based on your total estimated hours — the real plan
                adjusts continuously from there. If it still feels off after building, add more daily
                hours or trim the syllabus and rebuild.
              </p>
            )}
          </div>
        )}
      </div>

      <button
        onClick={finalize}
        disabled={loading}
        className="mt-6 w-full rounded-card bg-brand px-4 py-3 font-medium text-white transition hover:bg-brand/90 disabled:opacity-50"
      >
        {loading ? BUILD_STAGES[buildStage] : "Confirm & build my plan"}
      </button>
    </div>
  );
}
