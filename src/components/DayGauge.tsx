function levelFor(ratio: number): "green" | "yellow" | "red" {
  if (ratio <= 0.7) return "green";
  if (ratio <= 1.0) return "yellow";
  return "red";
}

const FILL: Record<string, string> = {
  green: "linear-gradient(to top, #16a34a, #22c55e)",
  yellow: "linear-gradient(to top, #d97706, #f59e0b)",
  red: "linear-gradient(to top, #dc2626, #ef4444)",
};

export function DayGauge({
  plannedHours,
  availableHours,
  height = 44,
}: {
  plannedHours: number;
  availableHours: number;
  height?: number;
}) {
  const ratio = availableHours > 0 ? plannedHours / availableHours : plannedHours > 0 ? 2 : 0;
  const level = levelFor(ratio);
  const pct = Math.min(100, Math.round(ratio * 100));

  return (
    <div
      className="load-gauge group relative"
      style={{ height }}
      title={`Capacity Load: ${plannedHours.toFixed(1)}h / ${availableHours.toFixed(1)}h free (${pct}%)`}
    >
      <span
        style={{ height: `${pct}%`, background: FILL[level] }}
        className="shadow-sm transition-all duration-300 group-hover:brightness-110"
      />
    </div>
  );
}

