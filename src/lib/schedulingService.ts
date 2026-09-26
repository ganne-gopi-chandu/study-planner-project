import * as repo from "./repo";
import { isIndianHoliday } from "./indianHolidays";
import { notifyUser } from "./webPush";
import {
  requiredTime,
  allocateSplit,
  priorityWeight,
  feasibility,
  updateFactorsFromSessions,
  updateFactorsFromQuiz,
  redistributeShortfall,
  reallocateFreedTime,
  checkManualDrag,
  type DaySlot,
  type FeasibilityResult,
  type TopicFactors,
} from "./planningEngine";
import type { StudyTask, TaskType, Topic } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_FREE_HOURS = 3;
const WEEKLY_CAP_PER_TOPIC = 3; // spread study across topics rather than binging one

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function daysBetween(a: Date, b: Date): number {
  return Math.max(0, Math.ceil((b.getTime() - a.getTime()) / DAY_MS));
}

// ---------------------------------------------------------------------------
// Availability -> DaySlot helpers
// ---------------------------------------------------------------------------

async function buildWeekDaySlots(userId: string, weekStart: Date): Promise<DaySlot[]> {
  const existingTasks = await repo.listTasksForUser(userId);
  const dayIsos = Array.from({ length: 7 }).map((_, i) =>
    toIsoDate(new Date(weekStart.getTime() + i * DAY_MS))
  );
  const availMap = await repo.getAvailabilityForDays(userId, dayIsos);

  const slots: DaySlot[] = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStart.getTime() + i * DAY_MS);
    const iso = dayIsos[i];
    const avail = availMap.get(iso);
    // A holiday is 0 hours by default (Section 2a), but an explicit
    // student-set availability record for that exact day always overrides it.
    const availableHours = avail
      ? avail.freeHours
      : isIndianHoliday(iso)
      ? 0
      : DEFAULT_FREE_HOURS;
    const plannedHours = existingTasks
      .filter((t) => t.scheduledDay === iso)
      .reduce((s, t) => s + t.plannedDuration, 0);
    slots.push({
      date: iso,
      availableHours,
      plannedHours,
      isPast: date.getTime() < Date.now() - DAY_MS,
    });
  }
  return slots;
}

async function getSubjectWeightage(examId: string, subjectId: string): Promise<number> {
  return repo.getExamSubjectWeightage(examId, subjectId);
}

// ---------------------------------------------------------------------------
// Generate the week's schedule for a user across all of their active exams
// ---------------------------------------------------------------------------

export interface GenerateWeekResult {
  createdTasks: StudyTask[];
  perExamFeasibility: { examId: string; examName: string; feasibility: FeasibilityResult }[];
  skippedTopics: { topicId: string; chapter: string; reason: string }[];
}

export async function generateWeek(userId: string, weekStartIso: string): Promise<GenerateWeekResult> {
  const weekStart = new Date(weekStartIso + "T00:00:00.000Z");
  const exams = await repo.listExams(userId);
  const skippedTopics: GenerateWeekResult["skippedTopics"] = [];

  // Clear this week's non-manually-edited tasks so regeneration doesn't duplicate.
  const slots = await buildWeekDaySlots(userId, weekStart);
  const weekDates = new Set(slots.map((s) => s.date));
  const allTasks = await repo.listTasksForUser(userId);
  for (const t of allTasks) {
    if (weekDates.has(t.scheduledDay) && !t.isManuallyEdited && t.status === "PENDING") {
      await repo.deleteTask(t.id);
    }
  }
  // Recompute slot capacity after clearing (manual tasks remain accounted for).
  const freshSlots = await buildWeekDaySlots(userId, weekStart);

  // Build topic -> exams map (a topic can belong to >1 exam via shared subject, Step 3a)
  const topicExamMap = new Map<string, { topic: Topic; examIds: string[] }>();
  const examMap = new Map(exams.map((e) => [e.id, e]));
  // Per-exam batched lookups — fetched once per exam here rather than once
  // per topic inside the ranking loop below (that per-topic pattern is what
  // made a full-plan generation take minutes against a real remote
  // database instead of a few seconds — each query has real network
  // latency, unlike local Postgres where it's near-zero).
  const weightageByExam = new Map<string, Map<string, number>>();
  const overridesByExam = new Map<string, Map<string, number>>();

  for (const exam of exams) {
    const subjects = await repo.listSubjectsForExam(exam.id);
    const topics = await repo.listTopicsForSubjects(subjects.map((s) => s.id));
    for (const topic of topics) {
      const entry = topicExamMap.get(topic.id);
      if (entry) entry.examIds.push(exam.id);
      else topicExamMap.set(topic.id, { topic, examIds: [exam.id] });
    }
    weightageByExam.set(exam.id, await repo.listExamSubjectWeightages(exam.id));
    overridesByExam.set(exam.id, await repo.listExamTopicOverrides(exam.id));
  }

  const freshAllTasks = await repo.listTasksForUser(userId);
  const sessionsByTopic = await repo.listSessionsForTopics(
    Array.from(topicExamMap.keys())
  );

  // Priority-order the topics (Step 3), using the soonest exam each belongs to.
  const ranked: { topic: Topic; examIds: string[]; weight: number; remainingRequired: number }[] = [];
  for (const { topic, examIds } of topicExamMap.values()) {
    const soonestExam = examIds
      .map((id) => examMap.get(id))
      .filter((e): e is NonNullable<typeof e> => !!e)
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    if (!soonestExam) continue;

    const daysUntilExam = daysBetween(new Date(), new Date(soonestExam.date));
    const sessions = sessionsByTopic.get(topic.id) ?? [];
    const lastSession = sessions[sessions.length - 1];
    const daysSinceLastReview = lastSession
      ? daysBetween(new Date(lastSession.createdAt), new Date())
      : null;

    // Exam-specific subject weightage (e.g. NEET Biology carries more marks
    // than NEET Physics) scales importance for the soonest exam this topic
    // belongs to.
    const subjWeightage = weightageByExam.get(soonestExam.id)?.get(topic.subjectId) ?? 1.0;
    const topicIdx = Array.from(topicExamMap.keys()).indexOf(topic.id);
    const weight = priorityWeight({
      daysUntilExam,
      difficultyFactor: topic.difficultyFactor,
      weaknessFactor: topic.weaknessFactor,
      importanceWeight: topic.importanceWeight * subjWeightage,
      orderIndex: topicIdx >= 0 ? topicIdx : 0,
      daysSinceLastReview,
    });

    const totalTasksHours = freshAllTasks
      .filter((t) => t.topicId === topic.id)
      .reduce((s, t) => s + t.plannedDuration, 0);

    // Per-exam depth override (Phase 1/2 gap fix) — use the soonest exam's
    // override for baseline hours if one was set, else the topic's default.
    const overrideHours = overridesByExam.get(soonestExam.id)?.get(topic.id);
    const resolvedTopic = overrideHours != null ? { ...topic, baselineEstimatedHours: overrideHours } : topic;
    const remainingRequired = Math.max(0, requiredTime(resolvedTopic) - totalTasksHours);

    ranked.push({ topic, examIds, weight, remainingRequired });
  }

  const primaryExam = exams[0];
  const isRevisionMode = primaryExam?.examType === "REVISION_HIGH_YIELD";

  if (isRevisionMode) {
    // REVISION MODE: Chapters with higher weightage/importance covered FIRST!
    ranked.sort((a, b) => {
      const impA = a.topic.importanceWeight;
      const impB = b.topic.importanceWeight;
      if (impB !== impA) return impB - impA; // High weightage first
      return b.weight - a.weight;
    });
  } else {
    // LEARN MODE: All chapters included in strict textbook order-wise sequence!
    const topicKeys = Array.from(topicExamMap.keys());
    ranked.sort((a, b) => {
      const idxA = topicKeys.indexOf(a.topic.id);
      const idxB = topicKeys.indexOf(b.topic.id);
      return idxA - idxB; // Order-wise (Ch 1, Ch 2, Ch 3...)
    });
  }

  const createdTasks: StudyTask[] = [];

  for (const { topic, examIds, remainingRequired } of ranked) {
    if (remainingRequired <= 0) continue;

    const weeklyBudget = Math.min(remainingRequired, WEEKLY_CAP_PER_TOPIC);
    const split = allocateSplit(weeklyBudget);

    const chunks: { type: TaskType; hours: number }[] = (
      [
        { type: "LEARNING", hours: split.learning },
        { type: "PRACTICE", hours: split.practice },
        { type: "REVISION", hours: split.revision },
        { type: "BUFFER", hours: split.buffer },
      ] as { type: TaskType; hours: number }[]
    ).filter((c) => c.hours > 0.01);

    for (const chunk of chunks) {
      const placed = placeOnBestDay(freshSlots, chunk.hours, chunk.type);
      if (!placed) {
        skippedTopics.push({
          topicId: topic.id,
          chapter: topic.chapter,
          reason: "No available capacity left this week",
        });
        continue;
      }
      const task = await repo.createTask({
        topicId: topic.id,
        examId: examIds[0],
        examTagIds: examIds,
        taskType: chunk.type,
        plannedDuration: placed.hours,
        scheduledDay: placed.date,
        scheduledStart: null,
        deadline: null,
        status: "PENDING",
        isManuallyEdited: false,
      });
      createdTasks.push(task);
    }
  }

  // Sunday Rule: Create dedicated Sunday Mock Test task if Sunday slot exists
  const sundaySlot = freshSlots.find((s) => {
    const d = new Date(s.date + "T00:00:00");
    return d.getDay() === 0 && !s.isPast;
  });
  if (sundaySlot && exams.length > 0 && ranked.length > 0) {
    const sundayTaskExists = createdTasks.some((t) => t.scheduledDay === sundaySlot.date && t.taskType === "BUFFER");
    if (!sundayTaskExists) {
      const sundayMockTask = await repo.createTask({
        topicId: ranked[0].topic.id,
        examId: exams[0].id,
        examTagIds: exams.map((e) => e.id),
        taskType: "BUFFER",
        plannedDuration: Math.min(3.0, sundaySlot.availableHours || 3.0),
        scheduledDay: sundaySlot.date,
        scheduledStart: null,
        deadline: null,
        status: "PENDING",
        isManuallyEdited: false,
      });
      createdTasks.push(sundayMockTask);
    }
  }

  const perExamFeasibility = [];
  for (const exam of exams) {
    perExamFeasibility.push({
      examId: exam.id,
      examName: exam.name,
      feasibility: await computeExamFeasibility(userId, exam.id),
    });
  }

  return { createdTasks, perExamFeasibility, skippedTopics };
}

/** First-fit into the day with the most remaining room; splits the chunk
 * across multiple days if no single day has enough room (still respects
 * each day's availableHours ceiling). Pure/synchronous — operates on an
 * already-fetched slot array. */
function placeOnBestDay(
  slots: DaySlot[],
  hours: number,
  taskType: TaskType = "LEARNING"
): { date: string; hours: number } | null {
  const candidates = slots
    .filter((s) => {
      if (s.isPast) return false;
      const d = new Date(s.date + "T00:00:00");
      const isSunday = d.getDay() === 0;
      // Sunday Rule: Sunday is reserved exclusively for Mock Tests / Buffer!
      if (isSunday && taskType !== "BUFFER") return false;
      return true;
    })
    .sort((a, b) => {
      const roomA = a.availableHours - a.plannedHours;
      const roomB = b.availableHours - b.plannedHours;
      return roomB - roomA;
    });

  for (const day of candidates) {
    const room = day.availableHours - day.plannedHours;
    if (room >= hours) {
      day.plannedHours += hours;
      return { date: day.date, hours };
    }
  }
  // fall back: put whatever fits into the single best day (partial)
  const best = candidates[0];
  if (best) {
    const room = best.availableHours - best.plannedHours;
    if (room > 0.05) {
      best.plannedHours += room;
      return { date: best.date, hours: Math.round(room * 100) / 100 };
    }
  }
  return null;
}

export interface GeneratePlanResult {
  weeksGenerated: number;
  totalTasksCreated: number;
  perExamFeasibility: { examId: string; examName: string; feasibility: FeasibilityResult }[];
  skippedTopics: { topicId: string; chapter: string; reason: string }[];
  cappedAtWeeks: boolean;
}

const MAX_PLANNING_WEEKS = 26; // ~6 months — a sane cap so this can't run away

/**
 * Plans every week from the current week through the given exam's date
 * (or the furthest exam the user has, if no examId given), not just the
 * current week. Each week is generated with the same generateWeek() logic,
 * so once a topic's required_time is fully scheduled in an earlier week it
 * naturally stops being allocated further hours in later weeks.
 */
export async function generatePlanUntilExam(
  userId: string,
  examId?: string
): Promise<GeneratePlanResult> {
  const exams = await repo.listExams(userId);
  if (exams.length === 0) {
    return { weeksGenerated: 0, totalTasksCreated: 0, perExamFeasibility: [], skippedTopics: [], cappedAtWeeks: false };
  }

  const targetExam = examId
    ? exams.find((e) => e.id === examId)
    : exams.reduce((latest, e) => (e.date > latest.date ? e : latest), exams[0]);
  if (!targetExam) {
    return { weeksGenerated: 0, totalTasksCreated: 0, perExamFeasibility: [], skippedTopics: [], cappedAtWeeks: false };
  }

  const firstWeekStart = new Date();
  firstWeekStart.setUTCHours(0, 0, 0, 0);
  firstWeekStart.setUTCDate(firstWeekStart.getUTCDate() - firstWeekStart.getUTCDay());

  const examDate = new Date(targetExam.date + "T00:00:00.000Z");
  const weeksUntilExam = Math.ceil(
    (examDate.getTime() - firstWeekStart.getTime()) / (7 * DAY_MS)
  );
  const weeksToGenerate = Math.max(1, Math.min(weeksUntilExam, MAX_PLANNING_WEEKS));
  const cappedAtWeeks = weeksUntilExam > MAX_PLANNING_WEEKS;

  let totalTasksCreated = 0;
  const skippedTopics: GeneratePlanResult["skippedTopics"] = [];
  let lastFeasibility: GenerateWeekResult["perExamFeasibility"] = [];

  for (let w = 0; w < weeksToGenerate; w++) {
    const weekStart = new Date(firstWeekStart.getTime() + w * 7 * DAY_MS);
    const result = await generateWeek(userId, toIsoDate(weekStart));
    totalTasksCreated += result.createdTasks.length;
    skippedTopics.push(...result.skippedTopics);
    lastFeasibility = result.perExamFeasibility;
  }

  return {
    weeksGenerated: weeksToGenerate,
    totalTasksCreated,
    perExamFeasibility: lastFeasibility,
    skippedTopics,
    cappedAtWeeks,
  };
}

/** Returns a lightweight week-by-week summary (planned hours + feasibility
 * snapshot) from now through the exam date, for the calendar/roadmap view —
 * without creating or mutating any tasks. */
export async function getPlanOverview(userId: string, examId?: string) {
  const exams = await repo.listExams(userId);
  const targetExam = examId ? exams.find((e) => e.id === examId) : exams[0];
  const allTasks = await repo.listTasksForUser(userId);

  const weekBuckets: { weekStart: string; plannedHours: number; taskCount: number }[] = [];
  if (targetExam) {
    const firstWeekStart = new Date();
    firstWeekStart.setUTCHours(0, 0, 0, 0);
    firstWeekStart.setUTCDate(firstWeekStart.getUTCDate() - firstWeekStart.getUTCDay());
    const examDate = new Date(targetExam.date + "T00:00:00.000Z");
    const weeksUntilExam = Math.max(
      1,
      Math.min(Math.ceil((examDate.getTime() - firstWeekStart.getTime()) / (7 * DAY_MS)), MAX_PLANNING_WEEKS)
    );
    for (let w = 0; w < weeksUntilExam; w++) {
      const weekStart = new Date(firstWeekStart.getTime() + w * 7 * DAY_MS);
      const weekEnd = new Date(weekStart.getTime() + 7 * DAY_MS);
      const weekStartIso = toIsoDate(weekStart);
      const inWeek = allTasks.filter(
        (t) => t.scheduledDay >= weekStartIso && t.scheduledDay < toIsoDate(weekEnd)
      );
      weekBuckets.push({
        weekStart: weekStartIso,
        plannedHours: Math.round(inWeek.reduce((s, t) => s + t.plannedDuration, 0) * 100) / 100,
        taskCount: inWeek.length,
      });
    }
  }
  return { examId: targetExam?.id ?? null, examDate: targetExam?.date ?? null, weeks: weekBuckets };
}

// ---------------------------------------------------------------------------
// Mock tests (Section 2a) — a low subject score nudges that subject's
// topics' weakness_factor up, same cap/floor as the time-based signal.
// ---------------------------------------------------------------------------

export async function recordMockTest(input: {
  userId: string;
  examId: string;
  name: string;
  date: string;
  subjectScores: { subjectId: string; obtained: number; max: number }[];
}) {
  const mock = await repo.createMockTest(input);

  for (const s of input.subjectScores) {
    if (s.max <= 0) continue;
    const percent = s.obtained / s.max;
    if (percent >= 0.6) continue; // comfortable score — no adjustment needed

    const topics = await repo.listTopicsForSubjects([s.subjectId]);
    for (const topic of topics) {
      const bump = percent < 0.35 ? 0.2 : 0.1;
      const newWeakness = Math.min(2.0, topic.weaknessFactor + bump);
      await repo.updateTopic(topic.id, { weaknessFactor: Math.round(newWeakness * 100) / 100 });
    }
  }

  return mock;
}

export async function listMockTestsForUser(userId: string, examId?: string) {
  return repo.listMockTests(userId, examId);
}

export async function computeExamFeasibility(userId: string, examId: string): Promise<FeasibilityResult> {
  const exam = await repo.getExam(examId);
  if (!exam) {
    return { level: "red", ratio: Infinity, requiredRemainingHours: 0, availableRemainingHours: 0 };
  }
  const subjects = await repo.listSubjectsForExam(examId);
  const topics = await repo.listTopicsForSubjects(subjects.map((s) => s.id));
  const examTasks = await repo.listTasksForExam(examId);
  const overrides = await repo.listExamTopicOverrides(examId);

  let requiredRemainingHours = 0;
  for (const topic of topics) {
    const scheduledOrDone = examTasks
      .filter((t) => t.topicId === topic.id)
      .reduce((s, t) => s + t.plannedDuration, 0);
    const overrideHours = overrides.get(topic.id);
    const resolvedTopic = overrideHours != null ? { ...topic, baselineEstimatedHours: overrideHours } : topic;
    requiredRemainingHours += Math.max(0, requiredTime(resolvedTopic) - scheduledOrDone);
  }

  const today = new Date();
  const examDate = new Date(exam.date);
  const daysLeft = daysBetween(today, examDate);

  // One query for the whole remaining date range instead of one query per
  // day — daysLeft can be 500+ for a far-out exam, and this function runs
  // once per exam on every week of a full-plan generation, so the old
  // per-day loop compounded into tens of thousands of round trips.
  const dayIsos = Array.from({ length: daysLeft }).map((_, i) =>
    toIsoDate(new Date(today.getTime() + i * DAY_MS))
  );
  const availMap = await repo.getAvailabilityForDays(userId, dayIsos);
  let availableRemainingHours = 0;
  for (const iso of dayIsos) {
    availableRemainingHours += availMap.get(iso)?.freeHours ?? DEFAULT_FREE_HOURS;
  }

  return feasibility(requiredRemainingHours, availableRemainingHours);
}

// ---------------------------------------------------------------------------
// Session completion -> Step 1a auto-adjustment -> Step 5 A/B auto-reschedule
// ---------------------------------------------------------------------------

export interface CompleteSessionResult {
  updatedTopic: Topic;
  autoRescheduled: StudyTask[];
  requiresPrompt: boolean;
  overloadedDays: string[];
  spacedRevision?: StudyTask;
}

/**
 * Simple spaced-repetition interval (Section 2b: "simple interval, not full
 * SRS algorithm yet"). A strong quiz score pushes the next revision further
 * out; a weak one brings it back sooner.
 */
async function scheduleSpacedRevision(
  userId: string,
  completedTask: StudyTask,
  quizScore: number
): Promise<StudyTask | undefined> {
  const intervalDays = quizScore >= 0.8 ? 7 : quizScore >= 0.5 ? 3 : 1;
  const targetDate = new Date(Date.now() + intervalDays * DAY_MS);
  const targetIso = toIsoDate(targetDate);

  const weekStart = new Date(targetIso + "T00:00:00.000Z");
  weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay());
  const slots = await buildWeekDaySlots(userId, weekStart);
  const daySlot = slots.find((s) => s.date === targetIso);
  const room = daySlot ? daySlot.availableHours - daySlot.plannedHours : DEFAULT_FREE_HOURS;
  if (room < 0.2) return undefined; // no room — skip rather than force an overload

  return repo.createTask({
    topicId: completedTask.topicId,
    examId: completedTask.examId,
    examTagIds: completedTask.examTagIds,
    taskType: "REVISION",
    plannedDuration: 0.5,
    scheduledDay: targetIso,
    scheduledStart: null,
    deadline: null,
    status: "PENDING",
    isManuallyEdited: false,
  });
}

export async function completeTask(
  userId: string,
  taskId: string,
  actualDurationHours: number,
  quiz?: { quizScore: number; confidence: number }, // 0-1 each — Phase 2, Step 1a quiz branch
  focusScore?: number | null // Phase 3 focus timer signal (optional — see focusTimer notes)
): Promise<CompleteSessionResult> {
  const isOwner = await repo.verifyTaskOwner(taskId, userId);
  if (!isOwner) throw new Error("Task not found or unauthorized");
  const task = await repo.getTask(taskId);
  if (!task) throw new Error("Task not found");
  const topic = await repo.getTopic(task.topicId);
  if (!topic) throw new Error("Topic not found");

  await repo.createSession({
    taskId,
    startTime: null,
    endTime: new Date().toISOString(),
    plannedDuration: task.plannedDuration,
    actualDuration: actualDurationHours,
    focusScore: focusScore ?? null,
  });
  await repo.updateTask(taskId, { status: "DONE" });

  const rawSessions = await repo.listSessionsForTopic(topic.id);
  const sessions = rawSessions.map((s) => ({
    plannedDuration: s.plannedDuration,
    actualDuration: s.actualDuration,
    missed: s.actualDuration == null,
  }));

  const factorsBefore: TopicFactors = {
    baselineEstimatedHours: topic.baselineEstimatedHours,
    difficultyFactor: topic.difficultyFactor,
    weaknessFactor: topic.weaknessFactor,
    importanceWeight: topic.importanceWeight,
  };
  let factorsAfter = updateFactorsFromSessions(factorsBefore, sessions);

  let mastery = topic.mastery;
  let spacedRevision: StudyTask | undefined;

  if (quiz) {
    // Phase 2, Step 1a quiz branch — a second, independent signal on top of
    // the time-based one above (Section 3: "mastery and weakness_factor now
    // adjust from quiz results too, not just time").
    const finishedOnOrUnderTime = actualDurationHours <= task.plannedDuration * 1.05;
    factorsAfter = updateFactorsFromQuiz(
      factorsAfter,
      quiz.quizScore,
      quiz.confidence,
      finishedOnOrUnderTime
    );
    mastery = Math.max(0, Math.min(1, mastery * 0.5 + quiz.quizScore * 0.5));

    await repo.createReview({
      topicId: topic.id,
      quizScore: quiz.quizScore,
      confidence: quiz.confidence,
    });

    spacedRevision = await scheduleSpacedRevision(userId, task, quiz.quizScore);
  }

  const updatedTopic = (await repo.updateTopic(topic.id, {
    difficultyFactor: factorsAfter.difficultyFactor,
    weaknessFactor: factorsAfter.weaknessFactor,
    mastery,
  }))!;

  const autoRescheduled: StudyTask[] = [];
  let requiresPrompt = false;
  let overloadedDays: string[] = [];

  if (actualDurationHours > task.plannedDuration * 1.05) {
    // Step 5.A — ran over -> redistribute the shortfall
    const shortfall = actualDurationHours - task.plannedDuration;
    const weekStart = new Date();
    weekStart.setUTCHours(0, 0, 0, 0);
    const slots = (await buildWeekDaySlots(userId, weekStart)).filter((s) => !s.isPast);
    const result = redistributeShortfall(shortfall, topic.id, slots);
    requiresPrompt = result.requiresPrompt;
    overloadedDays = result.overloadedDays;

    for (const t of result.updatedTasks) {
      const created = await repo.createTask({
        topicId: topic.id,
        examId: task.examId,
        examTagIds: task.examTagIds,
        taskType: "BUFFER",
        plannedDuration: t.plannedDuration,
        scheduledDay: t.scheduledDay,
        scheduledStart: null,
        deadline: null,
        status: "PENDING",
        isManuallyEdited: false,
      });
      autoRescheduled.push(created);
    }
  } else if (actualDurationHours < task.plannedDuration * 0.95) {
    // Step 5.B — finished faster -> silently reallocate freed time
    const freed = task.plannedDuration - actualDurationHours;
    const userTasks = await repo.listTasksForUser(userId);
    const otherTopics = userTasks
      .filter((t) => t.status === "PENDING" && t.topicId !== topic.id)
      .map((t) => t.topicId);
    const uniqueTopicIds = Array.from(new Set(otherTopics)).slice(0, 3);
    const candidateTopics = await Promise.all(uniqueTopicIds.map((id) => repo.getTopic(id)));
    const candidates = candidateTopics
      .filter((t): t is Topic => !!t)
      .map((t) => ({ topicKey: t.id, weaknessFactor: t.weaknessFactor }));

    const allocations = reallocateFreedTime(freed, candidates);
    const weekStart = new Date();
    weekStart.setUTCHours(0, 0, 0, 0);
    const slots = (await buildWeekDaySlots(userId, weekStart)).filter((s) => !s.isPast);

    for (const a of allocations) {
      if (a.extraHours <= 0.02) continue;
      const placed = placeOnBestDay(slots, a.extraHours);
      if (!placed) continue;
      const created = await repo.createTask({
        topicId: a.topicKey,
        examId: task.examId,
        examTagIds: task.examTagIds,
        taskType: "REVISION",
        plannedDuration: placed.hours,
        scheduledDay: placed.date,
        scheduledStart: null,
        deadline: null,
        status: "PENDING",
        isManuallyEdited: false,
      });
      autoRescheduled.push(created);
    }
  }

  return { updatedTopic, autoRescheduled, requiresPrompt, overloadedDays, spacedRevision };
}

export async function markMissed(userId: string, taskId: string) {
  const isOwner = await repo.verifyTaskOwner(taskId, userId);
  if (!isOwner) throw new Error("Task not found or unauthorized");
  const task = await repo.getTask(taskId);
  if (!task) throw new Error("Task not found");
  const topic = await repo.getTopic(task.topicId);
  if (!topic) throw new Error("Topic not found");

  await repo.createSession({
    taskId,
    startTime: null,
    endTime: null,
    plannedDuration: task.plannedDuration,
    actualDuration: null,
    focusScore: null,
  });
  await repo.updateTask(taskId, { status: "MISSED" });

  const rawSessions = await repo.listSessionsForTopic(topic.id);
  const sessions = rawSessions.map((s) => ({
    plannedDuration: s.plannedDuration,
    actualDuration: s.actualDuration,
    missed: s.actualDuration == null,
  }));
  const updated = updateFactorsFromSessions(
    {
      baselineEstimatedHours: topic.baselineEstimatedHours,
      difficultyFactor: topic.difficultyFactor,
      weaknessFactor: topic.weaknessFactor,
      importanceWeight: topic.importanceWeight,
    },
    sessions
  );
  await repo.updateTopic(topic.id, { weaknessFactor: updated.weaknessFactor });

  const weekStart = new Date();
  weekStart.setUTCHours(0, 0, 0, 0);
  const slots = (await buildWeekDaySlots(userId, weekStart)).filter((s) => !s.isPast);
  // Best-effort push — never let a notification failure break the core
  // reschedule flow (see webPush.ts's own internal error handling too).
  notifyUser(userId, {
    title: "Session missed",
    body: `${topic.chapter} got pushed to a lighter day — check Week view if you want to adjust it.`,
    url: "/week",
  }).catch(() => {});

  return redistributeShortfall(task.plannedDuration, topic.id, slots);
}

// ---------------------------------------------------------------------------
// Manual edit / drag (Step 5.C + "manual edit is always available")
// ---------------------------------------------------------------------------

export async function applyManualEdit(
  userId: string,
  taskId: string,
  patch: {
    plannedDuration?: number;
    scheduledDay?: string;
    taskType?: TaskType;
  }
): Promise<StudyTask> {
  const isOwner = await repo.verifyTaskOwner(taskId, userId);
  if (!isOwner) throw new Error("Task not found or unauthorized");
  const updated = await repo.updateTask(taskId, { ...patch, isManuallyEdited: true });
  if (!updated) throw new Error("Task not found");
  return updated;
}

export async function unlockManualEdit(userId: string, taskId: string): Promise<StudyTask> {
  const isOwner = await repo.verifyTaskOwner(taskId, userId);
  if (!isOwner) throw new Error("Task not found or unauthorized");
  const updated = await repo.updateTask(taskId, { isManuallyEdited: false });
  if (!updated) throw new Error("Task not found");
  return updated;
}

export async function evaluateDrag(
  userId: string,
  taskId: string,
  targetDay: string
) {
  const isOwner = await repo.verifyTaskOwner(taskId, userId);
  if (!isOwner) throw new Error("Task not found or unauthorized");
  const task = await repo.getTask(taskId);
  if (!task) throw new Error("Task not found");

  const weekStart = new Date(targetDay + "T00:00:00.000Z");
  weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay());
  const slots = await buildWeekDaySlots(userId, weekStart);
  const daySlot = slots.find((s) => s.date === targetDay) ?? {
    date: targetDay,
    availableHours: DEFAULT_FREE_HOURS,
    plannedHours: 0,
    isPast: false,
  };

  const avail = await repo.getAvailabilityForDay(userId, targetDay);
  const restHours = avail ? 24 - avail.sleepHours - avail.collegeHours - avail.commuteHours - daySlot.plannedHours : 12;

  let examRequiredRemaining = 0;
  let examAvailableRemaining = 0;
  if (task.examId) {
    const f = await computeExamFeasibility(userId, task.examId);
    examRequiredRemaining = f.requiredRemainingHours;
    examAvailableRemaining = f.availableRemainingHours;
  }

  return checkManualDrag(
    daySlot,
    task.plannedDuration,
    examRequiredRemaining,
    examAvailableRemaining,
    restHours
  );
}

/** Applies one of the Step 5.C resolutions once the student has chosen. */
export async function resolveDrag(
  userId: string,
  taskId: string,
  targetDay: string,
  choice: "MOVE_ONLY_THIS_TASK" | "REBUILD_WEEK" | "SHRINK_AND_FOLLOW_UP"
): Promise<{ task: StudyTask; followUp?: StudyTask; weekRebuilt?: boolean }> {
  const isOwner = await repo.verifyTaskOwner(taskId, userId);
  if (!isOwner) throw new Error("Task not found or unauthorized");
  const task = await repo.getTask(taskId);
  if (!task) throw new Error("Task not found");

  if (choice === "MOVE_ONLY_THIS_TASK") {
    const updated = (await repo.updateTask(taskId, {
      scheduledDay: targetDay,
      isManuallyEdited: true,
    }))!;
    return { task: updated };
  }

  if (choice === "REBUILD_WEEK") {
    const updated = (await repo.updateTask(taskId, {
      scheduledDay: targetDay,
      isManuallyEdited: true,
    }))!;
    const weekStart = new Date(targetDay + "T00:00:00.000Z");
    weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay());
    await generateWeek(userId, toIsoDate(weekStart));
    return { task: updated, weekRebuilt: true };
  }

  // SHRINK_AND_FOLLOW_UP
  const weekStart = new Date(targetDay + "T00:00:00.000Z");
  weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay());
  const slots = await buildWeekDaySlots(userId, weekStart);
  const daySlot = slots.find((s) => s.date === targetDay);
  const room = daySlot ? Math.max(0, daySlot.availableHours - daySlot.plannedHours) : 0;
  const shrunkDuration = Math.max(0.25, Math.min(task.plannedDuration, room));
  const remainder = Math.max(0, task.plannedDuration - shrunkDuration);

  const updated = (await repo.updateTask(taskId, {
    scheduledDay: targetDay,
    plannedDuration: shrunkDuration,
    isManuallyEdited: true,
  }))!;

  let followUp: StudyTask | undefined;
  if (remainder > 0.05) {
    const placed = placeOnBestDay(
      slots.filter((s) => s.date !== targetDay),
      remainder
    );
    followUp = await repo.createTask({
      topicId: task.topicId,
      examId: task.examId,
      examTagIds: task.examTagIds,
      taskType: task.taskType,
      plannedDuration: placed?.hours ?? remainder,
      scheduledDay: placed?.date ?? targetDay,
      scheduledStart: null,
      deadline: null,
      status: "PENDING",
      isManuallyEdited: false,
    });
  }

  return { task: updated, followUp };
}
