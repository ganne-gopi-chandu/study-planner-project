/**
 * Assigns each subject a consistent color from the 6-color palette, based
 * on a hash of its name — so "Physics" is always the same color everywhere
 * in the app, session to session, without needing to store a color choice.
 * This is the app's signature visual element: subjects read like a
 * student's own highlighter-coded notes, not an arbitrary decoration.
 */

const PALETTE = [
  { text: "text-purple-300", bg: "bg-purple-500/20 border border-purple-500/30", dot: "bg-purple-400", raw: "#A855F7" },
  { text: "text-teal-300", bg: "bg-teal-500/20 border border-teal-500/30", dot: "bg-teal-400", raw: "#14B8A6" },
  { text: "text-amber-300", bg: "bg-amber-500/20 border border-amber-500/30", dot: "bg-amber-400", raw: "#F59E0B" },
  { text: "text-rose-300", bg: "bg-rose-500/20 border border-rose-500/30", dot: "bg-rose-400", raw: "#F43F5E" },
  { text: "text-blue-300", bg: "bg-blue-500/20 border border-blue-500/30", dot: "bg-blue-400", raw: "#3B82F6" },
  { text: "text-emerald-300", bg: "bg-emerald-500/20 border border-emerald-500/30", dot: "bg-emerald-400", raw: "#22C55E" },
];

function hashString(s: string): number {
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function subjectColor(subjectName: string) {
  if (!subjectName) return PALETTE[0];
  return PALETTE[hashString(subjectName) % PALETTE.length];
}
