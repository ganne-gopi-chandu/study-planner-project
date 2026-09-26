"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/apiClient";
import { X, Sparkles } from "lucide-react";
import type { TaskType } from "@/lib/types";

interface QuickSessionModalProps {
  onClose: () => void;
  onSuccess: () => void;
  defaultDate?: string;
}

export function QuickSessionModal({ onClose, onSuccess, defaultDate }: QuickSessionModalProps) {
  const [exams, setExams] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string>("");
  const [taskType, setTaskType] = useState<TaskType>("REVISION");
  const [duration, setDuration] = useState<number>(1.0);
  const [scheduledDay, setScheduledDay] = useState<string>(
    defaultDate || new Date().toISOString().slice(0, 10)
  );
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [{ tasks }, { exams }] = await Promise.all([api.listTasks(), api.listExams()]);
        setExams(exams);
        const uniqueTopicsMap = new Map<string, any>();
        for (const t of tasks) {
          if (t.topicId && !uniqueTopicsMap.has(t.topicId)) {
            uniqueTopicsMap.set(t.topicId, {
              id: t.topicId,
              chapter: t.topicChapter || t.chapter || "General Revision",
            });
          }
        }
        const topList = Array.from(uniqueTopicsMap.values());
        setTopics(topList);
        if (topList.length > 0) setSelectedTopicId(topList[0].id);
      } catch {
        // Error fallback
      }
    }
    load();
  }, []);

  async function handleCreate() {
    if (!selectedTopicId) return;
    setSubmitting(true);
    try {
      await api.createTask({
        topicId: selectedTopicId,
        examId: exams[0]?.id || null,
        examTagIds: exams[0] ? [exams[0].id] : [],
        taskType,
        plannedDuration: duration,
        scheduledDay,
        scheduledStart: null,
        deadline: null,
        status: "PENDING",
        isManuallyEdited: true,
      });
      onSuccess();
      onClose();
    } catch {
      // Error handling
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#171233] p-6 shadow-2xl space-y-5 animate-slide-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-600 text-white shadow-md">
              <Sparkles size={16} />
            </div>
            <h3 className="font-display text-lg font-bold text-white">Add Extra Study Session</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-purple-300/70 hover:bg-white/10 hover:text-white transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          {/* Topic Select */}
          <div className="space-y-1.5">
            <label className="font-semibold text-purple-200/80">Select Chapter / Topic</label>
            {topics.length > 0 ? (
              <select
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                className="w-full rounded-2xl border border-white/15 bg-black/30 p-3 text-sm text-white outline-none focus:border-purple-500"
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id} className="bg-[#171233] text-white">
                    {t.chapter}
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-purple-200/60 font-medium p-2 bg-black/20 rounded-xl">
                Generate or load a study plan first to pick chapters.
              </p>
            )}
          </div>

          {/* Session Type */}
          <div className="space-y-1.5">
            <label className="font-semibold text-purple-200/80">Session Focus</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(["LEARNING", "PRACTICE", "REVISION", "BUFFER"] as TaskType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTaskType(type)}
                  className={`rounded-xl py-2 font-bold text-[11px] border transition-all ${
                    taskType === type
                      ? "bg-purple-600 border-purple-400 text-white shadow-md"
                      : "border-white/10 bg-black/20 text-purple-200/70 hover:text-white"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-1.5">
            <label className="font-semibold text-purple-200/80">Planned Duration (Hours)</label>
            <div className="flex gap-2">
              {[0.5, 1.0, 1.5, 2.0, 3.0].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setDuration(h)}
                  className={`flex-1 rounded-xl py-2 font-mono font-bold text-xs border transition-all ${
                    duration === h
                      ? "bg-teal-600 border-teal-400 text-white shadow-md"
                      : "border-white/10 bg-black/20 text-purple-200/70 hover:text-white"
                  }`}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>

          {/* Date Picker */}
          <div className="space-y-1.5">
            <label className="font-semibold text-purple-200/80">Target Date</label>
            <input
              type="date"
              value={scheduledDay}
              onChange={(e) => setScheduledDay(e.target.value)}
              className="w-full rounded-2xl border border-white/15 bg-black/30 p-3 text-sm text-white outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={onClose}
            className="rounded-2xl px-4 py-2.5 text-xs font-semibold text-purple-200/70 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={submitting || !selectedTopicId}
            className="rounded-2xl bg-purple-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:bg-purple-500 disabled:opacity-50 transition-all"
          >
            {submitting ? "Adding..." : "Add Session"}
          </button>
        </div>
      </div>
    </div>
  );
}
