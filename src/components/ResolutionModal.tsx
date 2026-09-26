"use client";

import { MoveRight, RefreshCw, Scissors, AlertTriangle } from "lucide-react";

const COPY: Record<string, { title: string; body: string; icon: any }> = {
  MOVE_ONLY_THIS_TASK: {
    title: "Move only this task",
    body: "Keep everything else as-is — this day will run slightly over planned capacity.",
    icon: MoveRight,
  },
  REBUILD_WEEK: {
    title: "Rebuild the whole week",
    body: "Let the planner re-balance the remaining days evenly around this move.",
    icon: RefreshCw,
  },
  SHRINK_AND_FOLLOW_UP: {
    title: "Shrink & add follow-up",
    body: "Fit what fits today, and auto-create a follow-up revision for the remainder.",
    icon: Scissors,
  },
};

export function ResolutionModal({
  reason,
  options,
  onChoose,
  onClose,
}: {
  reason: string;
  options: string[];
  onChoose: (choice: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-panel p-7 shadow-2xl animate-slide-up space-y-5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-feasred/20 px-3 py-1 text-xs font-semibold text-feasred">
            <AlertTriangle size={14} /> Needs Decision
          </span>
          <span className="text-xs font-mono text-inkmuted">Schedule Conflict</span>
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{reason}</h2>
          <p className="mt-1 text-sm text-inkmuted">
            Choose how the scheduling engine should resolve this manual change.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {options.map((opt) => {
            const item = COPY[opt];
            const Icon = item?.icon ?? MoveRight;
            return (
              <button
                key={opt}
                onClick={() => onChoose(opt)}
                className="group flex items-start gap-3.5 rounded-2xl border border-line bg-paper/60 p-4 text-left transition-all hover:border-brand hover:bg-brandsoft/30 hover:shadow-md"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-panel text-brand border border-line group-hover:bg-brand group-hover:text-white transition-colors">
                  <Icon size={18} />
                </div>
                <div className="space-y-0.5">
                  <div className="font-semibold text-ink group-hover:text-brand transition-colors text-sm">
                    {item?.title ?? opt}
                  </div>
                  <div className="text-xs text-inkmuted leading-relaxed">{item?.body}</div>
                </div>
              </button>
            );
          })}
        </div>

        <button
          onClick={onClose}
          className="w-full text-center py-2.5 text-xs font-semibold text-inkmuted hover:text-ink transition-colors"
        >
          Cancel Drag
        </button>
      </div>
    </div>
  );
}

