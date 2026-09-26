"use client";

import { useState } from "react";
import { api } from "@/lib/apiClient";
import { X, Save, Sparkles, Calendar, Award, BookOpen, Plus, Trash2, Star, Layers, CheckCircle2 } from "lucide-react";

interface EditExamModalProps {
  exam: any;
  onClose: () => void;
  onUpdated: () => void;
}

export function EditExamModal({ exam, onClose, onUpdated }: EditExamModalProps) {
  const [name, setName] = useState(exam.name || "");
  const [date, setDate] = useState(exam.date || "");
  const [targetScore, setTargetScore] = useState(exam.targetScore || "");
  const [priority, setPriority] = useState<number>(exam.priority || 1);
  const [examType, setExamType] = useState<string>(exam.examType || "LEARN_SEQUENTIAL");

  // Local state for subjects & topics editing
  const [subjects, setSubjects] = useState<any[]>(() => {
    if (exam.subjects && exam.subjects.length > 0) {
      return exam.subjects.map((s: any) => ({
        id: s.id,
        name: s.name,
        weightage: s.weightage ?? 1.0,
        topics: (s.topics || exam.topics?.filter((t: any) => t.subjectId === s.id) || []).map((t: any) => ({
          id: t.id,
          chapter: t.chapter,
          baselineEstimatedHours: t.baselineEstimatedHours ?? 2.0,
          importanceWeight: t.importanceWeight ?? 1.0,
        })),
      }));
    }
    return [];
  });

  const [deletedTopicIds, setDeletedTopicIds] = useState<string[]>([]);
  const [newChapterInputs, setNewChapterInputs] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleToggleStar(subjectIdx: number, topicIdx: number) {
    const next = [...subjects];
    const t = next[subjectIdx].topics[topicIdx];
    t.importanceWeight = t.importanceWeight >= 1.2 ? 1.0 : 1.5;
    setSubjects(next);
  }

  function handleUpdateTopicHours(subjectIdx: number, topicIdx: number, hours: number) {
    const next = [...subjects];
    next[subjectIdx].topics[topicIdx].baselineEstimatedHours = Math.max(0.5, hours);
    setSubjects(next);
  }

  function handleRemoveTopic(subjectIdx: number, topicIdx: number) {
    const next = [...subjects];
    const removed = next[subjectIdx].topics.splice(topicIdx, 1)[0];
    if (removed && removed.id) {
      setDeletedTopicIds((prev) => [...prev, removed.id]);
    }
    setSubjects(next);
  }

  function handleAddChapter(subjectIdx: number) {
    const subj = subjects[subjectIdx];
    const inputVal = newChapterInputs[subj.name]?.trim();
    if (!inputVal) return;

    const next = [...subjects];
    next[subjectIdx].topics.push({
      chapter: inputVal,
      baselineEstimatedHours: 2.0,
      importanceWeight: 1.0,
    });
    setSubjects(next);
    setNewChapterInputs((prev) => ({ ...prev, [subj.name]: "" }));
  }

  async function handleSave() {
    if (!name || !date) {
      setError("Exam name and target date are required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.updateExam(exam.id, {
        name,
        date,
        targetScore: targetScore || null,
        priority,
        examType,
        subjects,
        deletedTopicIds,
      });

      // Trigger full plan regeneration with updated strategy mode & chapters
      await api.generateFullPlan(exam.id).catch(() => {});
      onUpdated();
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to update exam details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-md animate-fade-in">
      <div className="flex flex-col w-full max-w-2xl max-h-[85vh] rounded-3xl border border-white/15 bg-[#161230] shadow-2xl animate-slide-up overflow-hidden">
        {/* Sticky Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 bg-[#161230] shrink-0 z-20">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-lg shadow-purple-600/30">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white">Edit Exam & Syllabus Chapters</h3>
              <p className="text-xs font-semibold text-purple-200/70">{exam.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-purple-300/70 hover:bg-white/10 hover:text-white transition-all"
            title="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {error && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-300">
              {error}
            </div>
          )}
          {/* Core Exam Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-purple-200/90">Exam Title / Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. JEE Main 2026, NEET UG"
                className="w-full rounded-2xl border border-white/15 bg-black/40 p-3 text-sm text-white outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-purple-200/90 flex items-center gap-1.5">
                <Calendar size={13} className="text-purple-400" /> Target Exam Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-black/40 p-3 text-sm font-mono text-white outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-purple-200/90 flex items-center gap-1.5">
                <Award size={13} className="text-amber-400" /> Target Score / Rank Target
              </label>
              <input
                type="text"
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                placeholder="e.g. 280+ Marks, Rank < 1000"
                className="w-full rounded-2xl border border-white/15 bg-black/40 p-3 text-sm text-white outline-none focus:border-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-purple-200/90">Exam Priority Level</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { level: 1, label: "Normal" },
                  { level: 2, label: "High" },
                  { level: 3, label: "Top Priority" },
                ].map((item) => (
                  <button
                    key={item.level}
                    type="button"
                    onClick={() => setPriority(item.level)}
                    className={`rounded-2xl py-2.5 font-bold text-xs border transition-all ${
                      priority === item.level
                        ? "bg-purple-600 border-purple-400 text-white shadow-md"
                        : "bg-black/30 border-white/10 text-purple-200/70 hover:border-white/20"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Strategy Mode Picker (Learning & Revision 2 Ways) */}
          <div className="space-y-2 rounded-2xl border border-purple-500/30 bg-purple-950/40 p-4">
            <label className="font-bold text-white text-sm flex items-center gap-2">
              <Layers size={16} className="text-pink-400" /> Study Strategy Mode (Select How Schedule Learns)
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setExamType("LEARN_SEQUENTIAL")}
                className={`rounded-2xl p-3.5 border text-left transition-all space-y-1 ${
                  examType === "LEARN_SEQUENTIAL"
                    ? "bg-purple-600 border-purple-300 text-white shadow-lg shadow-purple-600/30"
                    : "bg-black/30 border-white/10 text-purple-200/70 hover:border-white/20"
                }`}
              >
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-emerald-300" /> 🟢 Order-Wise Learn Daily
                </div>
                <p className="text-[11px] opacity-80 font-normal leading-relaxed">
                  Schedules chapters in sequential textbook order (Ch 1, Ch 2...) with star marks on important topics.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setExamType("REVISION_HIGH_YIELD")}
                className={`rounded-2xl p-3.5 border text-left transition-all space-y-1 ${
                  examType === "REVISION_HIGH_YIELD"
                    ? "bg-purple-600 border-purple-300 text-white shadow-lg shadow-purple-600/30"
                    : "bg-black/30 border-white/10 text-purple-200/70 hover:border-white/20"
                }`}
              >
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <Star size={14} className="fill-amber-300 text-amber-300" /> ⚡ High-Yield Focus First
                </div>
                <p className="text-[11px] opacity-80 font-normal leading-relaxed">
                  Prioritizes high-weightage & weak chapters first based on urgency timeline.
                </p>
              </button>
            </div>
          </div>

          {/* Chapters & Topics Selector */}
          <div className="space-y-4 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="font-bold text-white text-sm flex items-center gap-2">
                <BookOpen size={16} className="text-teal-400" /> Selected Subjects & Chapter List
              </label>
              <span className="text-[11px] text-purple-200/60">
                Click ⭐ to toggle important chapters
              </span>
            </div>

            {subjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-purple-200/60">
                No subjects loaded for this exam.
              </div>
            ) : (
              <div className="space-y-4">
                {subjects.map((subj, sIdx) => (
                  <div key={subj.id || subj.name} className="rounded-2xl border border-white/10 bg-black/25 p-4 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-bold text-white text-sm">{subj.name}</span>
                      <span className="text-[11px] font-mono text-purple-300/80 bg-purple-500/20 border border-purple-500/30 px-2.5 py-0.5 rounded-full">
                        {subj.topics.length} chapters
                      </span>
                    </div>

                    {/* Chapter Cards List */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {subj.topics.map((top: any, tIdx: number) => {
                        const isStarred = top.importanceWeight >= 1.2;
                        return (
                          <div
                            key={top.id || tIdx}
                            className={`flex items-center justify-between rounded-xl border p-2.5 transition-all ${
                              isStarred
                                ? "border-amber-500/40 bg-amber-500/10"
                                : "border-white/10 bg-black/40"
                            }`}
                          >
                            <span className="font-semibold text-white text-xs truncate max-w-[140px]" title={top.chapter}>
                              {top.chapter}
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {/* Star Toggle */}
                              <button
                                type="button"
                                onClick={() => handleToggleStar(sIdx, tIdx)}
                                className={`p-1 rounded-lg border transition-all ${
                                  isStarred
                                    ? "bg-amber-500/30 border-amber-400 text-amber-300 shadow-sm"
                                    : "bg-white/5 border-white/10 text-purple-300/60 hover:text-white"
                                }`}
                                title={isStarred ? "Marked Important (Click to unstar)" : "Click to mark as Important"}
                              >
                                <Star size={13} className={isStarred ? "fill-amber-300 text-amber-300" : ""} />
                              </button>

                              {/* Hours selector */}
                              <input
                                type="number"
                                step={0.5}
                                min={0.5}
                                max={20}
                                value={top.baselineEstimatedHours}
                                onChange={(e) => handleUpdateTopicHours(sIdx, tIdx, parseFloat(e.target.value) || 2.0)}
                                className="w-12 rounded-lg border border-white/15 bg-black/60 px-1.5 py-0.5 text-center font-mono text-[11px] text-white outline-none"
                                title="Estimated baseline study hours"
                              />

                              {/* Delete Chapter */}
                              <button
                                type="button"
                                onClick={() => handleRemoveTopic(sIdx, tIdx)}
                                className="p-1 text-purple-300/60 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                                title="Remove chapter from exam"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add Custom Chapter Form */}
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder={`Add new chapter to ${subj.name}...`}
                        value={newChapterInputs[subj.name] || ""}
                        onChange={(e) =>
                          setNewChapterInputs((prev) => ({ ...prev, [subj.name]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddChapter(sIdx);
                          }
                        }}
                        className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white placeholder-purple-200/50 outline-none focus:border-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddChapter(sIdx)}
                        className="inline-flex items-center gap-1 rounded-xl bg-purple-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-purple-500 transition-all shadow-md"
                      >
                        <Plus size={13} /> Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10 bg-[#161230] shrink-0 z-20">
          <button
            onClick={onClose}
            className="rounded-2xl px-4 py-2.5 text-xs font-semibold text-purple-200/70 hover:bg-white/10 hover:text-white transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-purple-600 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:bg-purple-500 transition-all disabled:opacity-50"
          >
            <Save size={15} />
            <span>{saving ? "Saving Changes & Rebalancing..." : "Save Exam & Syllabus"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
