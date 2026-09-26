import { CheckCircle2, AlertTriangle, Flame } from "lucide-react";

const LABELS: Record<string, string> = {
  green: "On Track",
  yellow: "Tight, doable",
  red: "Time Overload",
};

const ICONS = {
  green: CheckCircle2,
  yellow: AlertTriangle,
  red: Flame,
};

const STYLE: Record<string, string> = {
  green: "bg-feasgreen/15 text-feasgreen border-feasgreen/30 shadow-sm shadow-feasgreen/10",
  yellow: "bg-feasyellow/15 text-amber-700 border-feasyellow/30 shadow-sm shadow-feasyellow/10",
  red: "bg-feasred/15 text-feasred border-feasred/30 shadow-sm shadow-feasred/10",
};

export function FeasibilityBadge({ level, showLabel = true }: { level: "green" | "yellow" | "red"; showLabel?: boolean }) {
  const Icon = ICONS[level];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tracking-wide transition-transform hover:scale-105 ${STYLE[level]}`}>
      <Icon size={13} className="shrink-0 animate-pulse" />
      {showLabel && <span>{LABELS[level]}</span>}
    </span>
  );
}

