/**
 * Local Indian academic calendar / holidays — Phase 2, Section 2a.
 *
 * A static list rather than a live calendar API (deliberate Phase 2 scope
 * cut — see README). Dates are the major national holidays that affect
 * every student regardless of state/board. When generating a schedule, a
 * day on this list is treated as 0 available hours UNLESS the student has
 * explicitly set their own availability for that exact day (an explicit
 * override always wins — see schedulingService.buildWeekDaySlots).
 */

export const INDIAN_HOLIDAYS_2026: { date: string; name: string }[] = [
  { date: "2026-01-01", name: "New Year's Day" },
  { date: "2026-01-14", name: "Makar Sankranti / Pongal" },
  { date: "2026-01-26", name: "Republic Day" },
  { date: "2026-03-04", name: "Holi" },
  { date: "2026-03-21", name: "Eid al-Fitr (est.)" },
  { date: "2026-04-03", name: "Good Friday" },
  { date: "2026-04-14", name: "Dr. Ambedkar Jayanti" },
  { date: "2026-05-27", name: "Eid al-Adha (est.)" },
  { date: "2026-08-15", name: "Independence Day" },
  { date: "2026-08-26", name: "Raksha Bandhan (est.)" },
  { date: "2026-09-04", name: "Janmashtami (est.)" },
  { date: "2026-09-25", name: "Eid-e-Milad (est.)" },
  { date: "2026-10-02", name: "Gandhi Jayanti" },
  { date: "2026-10-20", name: "Dussehra (est.)" },
  { date: "2026-11-08", name: "Diwali (est.)" },
  { date: "2026-11-09", name: "Govardhan Puja (est.)" },
  { date: "2026-12-25", name: "Christmas" },
];

const HOLIDAY_SET = new Set(INDIAN_HOLIDAYS_2026.map((h) => h.date));
const HOLIDAY_NAME = new Map(INDIAN_HOLIDAYS_2026.map((h) => [h.date, h.name]));

export function isIndianHoliday(dateIso: string): boolean {
  return HOLIDAY_SET.has(dateIso);
}
export function holidayName(dateIso: string): string | null {
  return HOLIDAY_NAME.get(dateIso) ?? null;
}
