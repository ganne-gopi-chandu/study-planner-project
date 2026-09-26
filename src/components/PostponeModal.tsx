"use client";

import { useState } from "react";
import { X, Calendar, ArrowRight, Forward } from "lucide-react";

interface PostponeModalProps {
  taskTitle: string;
  onClose: () => void;
  onConfirm: (targetDate: string) => void;
}

export function PostponeModal({ taskTitle, onClose, onConfirm }: PostponeModalProps) {
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const in2DaysStr = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const nextSundayStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
    return d.toISOString().slice(0, 10);
  })();

  const [selectedDate, setSelectedDate] = useState<string>(tomorrowStr);
  const [submitting, setSubmitting] = useState(false);

  function handleConfirm() {
    setSubmitting(true);
    onConfirm(selectedDate);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#171233] p-6 shadow-2xl space-y-5 animate-slide-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <Forward size={18} />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">Postpone Study Task</h3>
              <p className="text-xs font-semibold text-purple-200/70 line-clamp-1">{taskTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-purple-300/70 hover:bg-white/10 hover:text-white transition-all"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 text-xs">
          <label className="block font-bold text-purple-200/90">Select New Target Date to Postpone to:</label>

          {/* Quick Date Presets */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setSelectedDate(tomorrowStr)}
              className={`rounded-2xl p-3 border font-semibold text-left transition-all ${
                selectedDate === tomorrowStr
                  ? "bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-600/30"
                  : "bg-black/30 border-white/10 text-purple-200/70 hover:border-white/20"
              }`}
            >
              <div className="text-[10px] uppercase opacity-75">Tomorrow</div>
              <div className="text-sm font-bold mt-0.5">
                {new Date(tomorrowStr).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate(in2DaysStr)}
              className={`rounded-2xl p-3 border font-semibold text-left transition-all ${
                selectedDate === in2DaysStr
                  ? "bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-600/30"
                  : "bg-black/30 border-white/10 text-purple-200/70 hover:border-white/20"
              }`}
            >
              <div className="text-[10px] uppercase opacity-75">In 2 Days</div>
              <div className="text-sm font-bold mt-0.5">
                {new Date(in2DaysStr).toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedDate(nextSundayStr)}
              className={`rounded-2xl p-3 border font-semibold text-left transition-all ${
                selectedDate === nextSundayStr
                  ? "bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-600/30"
                  : "bg-black/30 border-white/10 text-purple-200/70 hover:border-white/20"
              }`}
            >
              <div className="text-[10px] uppercase opacity-75">Next Sunday</div>
              <div className="text-sm font-bold mt-0.5">
                {new Date(nextSundayStr).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
              </div>
            </button>
          </div>

          {/* Custom Date Input */}
          <div className="space-y-1.5 pt-1">
            <label className="font-semibold text-purple-200/70 flex items-center gap-1.5">
              <Calendar size={13} /> Or Pick Specific Custom Date:
            </label>
            <input
              type="date"
              value={selectedDate}
              min={tomorrowStr}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full rounded-2xl border border-white/15 bg-black/40 p-3 text-sm font-mono text-white outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
          <button
            onClick={onClose}
            className="rounded-2xl px-4 py-2.5 text-xs font-semibold text-purple-200/70 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition-all disabled:opacity-50"
          >
            <span>{submitting ? "Rescheduling..." : "Confirm Postpone"}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
