"use client";

import { Printer } from "lucide-react";

export function ScheduleExporter() {
  function handlePrint() {
    window.print();
  }

  return (
    <button
      onClick={handlePrint}
      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-white/10 hover:text-white transition-all shadow-sm"
      title="Print or Save Schedule as PDF"
    >
      <Printer size={14} />
      <span>Print PDF</span>
    </button>
  );
}
