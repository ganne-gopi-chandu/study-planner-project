/**
 * Planning Engine — Phase 1 (rule-based, no ML, no manual difficulty input)
 *
 * This module is the "core IP" referenced in the project plan (Section 3 / 11.4).
 * It is intentionally pure (no DB, no framework) so it can be unit tested in
 * isolation and reused by any API route or job that needs to (re)plan.
 *
 * Implements:
 *  Step 0  — initial neutral factors
 *  Step 1  — required_time formula
 *  Step 1a — automatic difficulty_factor / weakness_factor updates (time-based, Phase 1)
 *  Step 2  — time allocation split (50/25/15/10)
 *  Step 3  — prioritization weights
 *  Step 3a — multi-exam shared-subject conflict handling
 *  Step 4  — feasibility / burnout score (green/yellow/red)
 *  Step 5  — automatic rescheduling (delay, fast-completion, manual-drag resolution)
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TopicFactors {
  baselineEstimatedHours: number;
  difficultyFactor: number; // starts at 1.0
  weaknessFactor: number; // starts at 1.0
  importanceWeight: number; // marks weightage, starts at 1.0
}

export interface SessionSignal {
  plannedDuration: number;
  actualDuration: number | null; // null = missed/not yet done
  missed: boolean;
}

export const FACTOR_LIMITS = {
  difficultyMax: 2.0,
  difficultyMin: 0.7,
  weaknessMax: 2.0,
  weaknessMin: 0.7,
  step: 0.1,
};

const MOVING_AVERAGE_WINDOW = 3;

// ---------------------------------------------------------------------------
// Step 1 — required_time
// ---------------------------------------------------------------------------

export function requiredTime(topic: TopicFactors): number {
  return (
    topic.baselineEstimatedHours * topic.difficultyFactor * topic.weaknessFactor
  );
}

// ---------------------------------------------------------------------------
// Step 1a — automatic factor updates from time-based signals only (Phase 1)
// Uses a moving average over the last N sessions so a single outlier session
// doesn't overcorrect the whole plan.
// ---------------------------------------------------------------------------

export function updateFactorsFromSessions(
  topic: TopicFactors,
  recentSessions: SessionSignal[]
): TopicFactors {
  const window = recentSessions.slice(-MOVING_AVERAGE_WINDOW);
  if (window.length === 0) return topic;

  const completed = window.filter((s) => !s.missed && s.actualDuration != null);
  const missedCount = window.filter((s) => s.missed).length;

  let difficultyFactor = topic.difficultyFactor;
  let weaknessFactor = topic.weaknessFactor;

  if (completed.length > 0) {
    const avgRatio =
      completed.reduce((sum, s) => sum + (s.actualDuration! / s.plannedDuration), 0) /
      completed.length;

    if (avgRatio > 1.05) {
      // consistently over planned time -> nudge difficulty up
      difficultyFactor = clamp(
        difficultyFactor + FACTOR_LIMITS.step,
        FACTOR_LIMITS.difficultyMin,
        FACTOR_LIMITS.difficultyMax
      );
    } else if (avgRatio < 0.95) {
      // consistently finishing faster -> nudge difficulty down
      difficultyFactor = clamp(
        difficultyFactor - FACTOR_LIMITS.step,
        FACTOR_LIMITS.difficultyMin,
        FACTOR_LIMITS.difficultyMax
      );
    }
  }

  if (missedCount > 0) {
    // any missed/delayed session in the window -> topic falling behind
    weaknessFactor = clamp(
      weaknessFactor + FACTOR_LIMITS.step * missedCount,
      FACTOR_LIMITS.weaknessMin,
      FACTOR_LIMITS.weaknessMax
    );
  } else if (completed.length === window.length) {
    // full window completed on time with no misses -> ease weakness back down slowly
    const allOnOrUnderTime = completed.every(
      (s) => s.actualDuration! <= s.plannedDuration * 1.05
    );
    if (allOnOrUnderTime) {
      weaknessFactor = clamp(
        weaknessFactor - FACTOR_LIMITS.step / 2,
        FACTOR_LIMITS.weaknessMin,
        FACTOR_LIMITS.weaknessMax
      );
    }
  }

  return { ...topic, difficultyFactor, weaknessFactor };
}

/** Phase 2 hook (quiz-based signals) — not called by the Phase 1 engine, but
 * kept here so the interface exists and Phase 2 doesn't restructure this file. */
export function updateFactorsFromQuiz(
  topic: TopicFactors,
  quizScore: number, // 0-1
  confidence: number, // 0-1
  finishedOnOrUnderTime: boolean
): TopicFactors {
  let { difficultyFactor, weaknessFactor } = topic;
  if (quizScore < 0.6 || confidence < 0.5) {
    weaknessFactor = clamp(
      weaknessFactor + FACTOR_LIMITS.step,
      FACTOR_LIMITS.weaknessMin,
      FACTOR_LIMITS.weaknessMax
    );
  } else if (quizScore >= 0.8 && finishedOnOrUnderTime) {
    difficultyFactor = clamp(
      difficultyFactor - FACTOR_LIMITS.step,
      FACTOR_LIMITS.difficultyMin,
      FACTOR_LIMITS.difficultyMax
    );
    weaknessFactor = clamp(
      weaknessFactor - FACTOR_LIMITS.step,
      FACTOR_LIMITS.weaknessMin,
      FACTOR_LIMITS.weaknessMax
    );
  }
  return { ...topic, difficultyFactor, weaknessFactor };
}

// ---------------------------------------------------------------------------
// Step 2 — allocation split
// ---------------------------------------------------------------------------

export interface AllocationSplit {
  learning: number;
  practice: number;
  revision: number;
  buffer: number;
}

export function allocateSplit(totalRequiredHours: number): AllocationSplit {
  return {
    learning: round2(totalRequiredHours * 0.5),
    practice: round2(totalRequiredHours * 0.25),
    revision: round2(totalRequiredHours * 0.15),
    buffer: round2(totalRequiredHours * 0.1),
  };
}

// ---------------------------------------------------------------------------
// Step 3 — prioritization weight
// Higher weight = scheduled sooner / more often.
// ---------------------------------------------------------------------------

export interface PriorityInput {
  daysUntilExam: number;
  difficultyFactor: number;
  weaknessFactor: number;
  importanceWeight: number;
  orderIndex?: number; // order index of topic in syllabus (0, 1, 2...)
  daysSinceLastReview: number | null; // null = never reviewed
}

export function priorityWeight(input: PriorityInput): number {
  const examUrgency = 1 / Math.max(1, input.daysUntilExam); // sooner exam -> bigger
  const difficultyBoost = (input.difficultyFactor + input.weaknessFactor) / 2;
  const spacedRepetitionBoost =
    input.daysSinceLastReview == null
      ? 1.2 // never reviewed -> mild boost so it doesn't get starved
      : 1 + Math.min(input.daysSinceLastReview, 30) / 30; // up to 2x after 30 days

  if (input.daysUntilExam <= 30) {
    // SHORT TIMELINE (Urgent): Give high-importance / high-weightage topics priority first
    const importanceBoost = Math.pow(input.importanceWeight, 1.8);
    return examUrgency * 10 * difficultyBoost * importanceBoost * spacedRepetitionBoost;
  } else {
    // LONG TIMELINE (Plenty of time): Order-wise according to the syllabus chapter sequence
    const chapterOrderFactor = input.orderIndex != null ? 1 / (1 + input.orderIndex * 0.1) : 1.0;
    return examUrgency * 5 * input.importanceWeight * chapterOrderFactor * difficultyBoost * spacedRepetitionBoost;
  }
}

// ---------------------------------------------------------------------------
// Step 3a — multi-exam shared-subject conflict handling
// "subjects are shared, exams are not" — merge required_time contributions
// from each exam for a shared topic, but keep per-exam feasibility separate.
// ---------------------------------------------------------------------------

export interface ExamTopicContribution {
  examId: string;
  topicKey: string; // e.g. `${subjectName}::${chapter}` — identifies the shared topic
  topic: TopicFactors;
  daysUntilExam: number;
}

export interface MergedTopic {
  topicKey: string;
  totalRequiredTime: number;
  perExam: { examId: string; requiredTime: number; daysUntilExam: number }[];
}

/** Step 3a.1 + 3a.2 — merge shared topics across exams, summing required_time
 * but tagging which exam(s) each contribution counts toward. */
export function mergeSharedTopics(
  contributions: ExamTopicContribution[]
): MergedTopic[] {
  const byKey = new Map<string, ExamTopicContribution[]>();
  for (const c of contributions) {
    const list = byKey.get(c.topicKey) ?? [];
    list.push(c);
    byKey.set(c.topicKey, list);
  }

  const merged: MergedTopic[] = [];
  for (const [topicKey, list] of byKey) {
    const perExam = list.map((c) => ({
      examId: c.examId,
      requiredTime: requiredTime(c.topic),
      daysUntilExam: c.daysUntilExam,
    }));
    merged.push({
      topicKey,
      totalRequiredTime: round2(
        perExam.reduce((sum, e) => sum + e.requiredTime, 0)
      ),
      perExam,
    });
  }
  return merged;
}

// ---------------------------------------------------------------------------
// Step 4 — feasibility / burnout score, computed PER EXAM (Step 3a.3)
// ---------------------------------------------------------------------------

export type FeasibilityLevel = "green" | "yellow" | "red";

export interface FeasibilityResult {
  level: FeasibilityLevel;
  ratio: number; // requiredRemaining / availableRemaining
  requiredRemainingHours: number;
  availableRemainingHours: number;
}

export function feasibility(
  requiredRemainingHours: number,
  availableRemainingHours: number
): FeasibilityResult {
  // Guard: an exam with no remaining time left and no remaining requirement
  // is trivially feasible (nothing left to do).
  if (requiredRemainingHours <= 0) {
    return {
      level: "green",
      ratio: 0,
      requiredRemainingHours,
      availableRemainingHours,
    };
  }
  if (availableRemainingHours <= 0) {
    return {
      level: "red",
      ratio: Infinity,
      requiredRemainingHours,
      availableRemainingHours,
    };
  }

  const ratio = requiredRemainingHours / availableRemainingHours;
  let level: FeasibilityLevel;
  if (ratio <= 0.7) level = "green";
  else if (ratio <= 1.0) level = "yellow";
  else level = "red";

  return { level, ratio: round2(ratio), requiredRemainingHours, availableRemainingHours };
}

// ---------------------------------------------------------------------------
// Step 5 — automatic rescheduling
// ---------------------------------------------------------------------------

export interface DaySlot {
  date: string; // ISO date, no time
  availableHours: number;
  plannedHours: number; // sum of tasks currently scheduled on this day
  isPast: boolean;
}

export interface ReschedulableTask {
  id: string;
  topicKey: string;
  plannedDuration: number;
  scheduledDay: string; // ISO date
  isManuallyEdited: boolean;
  status: "PENDING" | "IN_PROGRESS" | "DONE" | "MISSED";
}

export interface RedistributionResult {
  updatedTasks: ReschedulableTask[];
  overloadedDays: string[]; // days that exceeded availableHours even after best-effort redistribution
  requiresPrompt: boolean; // true => surface the 3-choice resolution modal
}

/**
 * Step 5.A — topic delayed / session missed.
 * Redistributes the shortfall hours across future available slots, favoring
 * earlier and least-loaded days first. Manually-edited tasks are treated as
 * fixed and are skipped as redistribution targets for *resizing*, though new
 * shortfall time can still be placed on the same day around them.
 * Only sets requiresPrompt=true if no combination of future days can absorb
 * the shortfall without exceeding availableHours.
 */
export function redistributeShortfall(
  shortfallHours: number,
  topicKey: string,
  futureDays: DaySlot[]
): RedistributionResult {
  const days = futureDays
    .filter((d) => !d.isPast)
    .map((d) => ({ ...d }))
    .sort((a, b) => {
      const roomA = a.availableHours - a.plannedHours;
      const roomB = b.availableHours - b.plannedHours;
      // earliest day first, then least-loaded (most room) first
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return roomB - roomA;
    });

  let remaining = shortfallHours;
  const updatedTasks: ReschedulableTask[] = [];
  const overloadedDays: string[] = [];

  for (const day of days) {
    if (remaining <= 0) break;
    const room = Math.max(0, day.availableHours - day.plannedHours);
    if (room <= 0) continue;

    const take = Math.min(room, remaining);
    updatedTasks.push({
      id: `auto-${topicKey}-${day.date}`,
      topicKey,
      plannedDuration: round2(take),
      scheduledDay: day.date,
      isManuallyEdited: false,
      status: "PENDING",
    });
    remaining = round2(remaining - take);
  }

  const requiresPrompt = remaining > 0.01;
  if (requiresPrompt && days.length > 0) {
    overloadedDays.push(days[days.length - 1].date);
  }

  return { updatedTasks, overloadedDays, requiresPrompt };
}

/**
 * Step 5.B — topic completed faster than planned.
 * Freed time is silently reallocated: pulled forward into the weakest topic,
 * added to buffer, or used to advance revision. No prompt is ever needed here.
 */
export function reallocateFreedTime(
  freedHours: number,
  candidateTopics: { topicKey: string; weaknessFactor: number }[]
): { topicKey: string; extraHours: number }[] {
  if (candidateTopics.length === 0 || freedHours <= 0) return [];

  const totalWeakness = candidateTopics.reduce((s, t) => s + t.weaknessFactor, 0);
  if (totalWeakness === 0) return [];

  return candidateTopics.map((t) => ({
    topicKey: t.topicKey,
    extraHours: round2((t.weaknessFactor / totalWeakness) * freedHours),
  }));
}

export type ResolutionChoice =
  | "MOVE_ONLY_THIS_TASK"
  | "REBUILD_WEEK"
  | "SHRINK_AND_FOLLOW_UP";

export interface ManualDragCheck {
  overloaded: boolean;
  displacementNeeded: boolean;
  examStillAchievable: boolean;
  cutsIntoRestTime: boolean;
}

/**
 * Step 5.C — student manually drags a task to another day.
 * Runs the 4 checks and, if any trade-off exists, returns the 3 resolution
 * options instead of silently moving the task.
 */
export function checkManualDrag(
  targetDay: DaySlot,
  taskDuration: number,
  examRemainingRequiredHours: number,
  examRemainingAvailableHours: number,
  targetDayRestHours: number,
  minimumRestHours = 7
): { check: ManualDragCheck; options: ResolutionChoice[] | null } {
  const newLoad = targetDay.plannedHours + taskDuration;
  const overloaded = newLoad > targetDay.availableHours;
  const displacementNeeded = overloaded;
  const examStillAchievable =
    examRemainingRequiredHours <= examRemainingAvailableHours;
  const cutsIntoRestTime = targetDayRestHours < minimumRestHours;

  const check: ManualDragCheck = {
    overloaded,
    displacementNeeded,
    examStillAchievable,
    cutsIntoRestTime,
  };

  const needsPrompt = overloaded || !examStillAchievable || cutsIntoRestTime;
  return {
    check,
    options: needsPrompt
      ? ["MOVE_ONLY_THIS_TASK", "REBUILD_WEEK", "SHRINK_AND_FOLLOW_UP"]
      : null,
  };
}

// ---------------------------------------------------------------------------
// Manual edit handling — engine treats manually-edited tasks as fixed
// ---------------------------------------------------------------------------

/** Filters out manually-edited tasks from a redistribution/rebalance candidate
 * set, per the design rule: "engine treats manually-edited tasks as fixed —
 * it will redistribute other tasks around a manually-edited one." */
export function excludeFixedTasks<T extends { isManuallyEdited: boolean }>(
  tasks: T[]
): T[] {
  return tasks.filter((t) => !t.isManuallyEdited);
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, round2(value)));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
