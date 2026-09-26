import { describe, it, expect } from "vitest";
import {
  requiredTime,
  updateFactorsFromSessions,
  allocateSplit,
  priorityWeight,
  mergeSharedTopics,
  feasibility,
  redistributeShortfall,
  reallocateFreedTime,
  checkManualDrag,
  excludeFixedTasks,
  FACTOR_LIMITS,
  type TopicFactors,
  type DaySlot,
} from "../src/lib/planningEngine";

const neutralTopic: TopicFactors = {
  baselineEstimatedHours: 10,
  difficultyFactor: 1.0,
  weaknessFactor: 1.0,
  importanceWeight: 1.0,
};

describe("Step 1 — requiredTime", () => {
  it("equals baseline when factors are neutral", () => {
    expect(requiredTime(neutralTopic)).toBe(10);
  });

  it("scales up with difficulty and weakness", () => {
    const t = { ...neutralTopic, difficultyFactor: 1.5, weaknessFactor: 1.2 };
    expect(requiredTime(t)).toBeCloseTo(18, 5);
  });
});

describe("Step 1a — updateFactorsFromSessions", () => {
  it("nudges difficulty up when sessions consistently overrun", () => {
    const sessions = [
      { plannedDuration: 1, actualDuration: 1.5, missed: false },
      { plannedDuration: 1, actualDuration: 1.4, missed: false },
      { plannedDuration: 1, actualDuration: 1.6, missed: false },
    ];
    const updated = updateFactorsFromSessions(neutralTopic, sessions);
    expect(updated.difficultyFactor).toBeGreaterThan(neutralTopic.difficultyFactor);
  });

  it("nudges difficulty down when consistently finishing faster", () => {
    const sessions = [
      { plannedDuration: 1, actualDuration: 0.6, missed: false },
      { plannedDuration: 1, actualDuration: 0.7, missed: false },
      { plannedDuration: 1, actualDuration: 0.5, missed: false },
    ];
    const updated = updateFactorsFromSessions(neutralTopic, sessions);
    expect(updated.difficultyFactor).toBeLessThan(neutralTopic.difficultyFactor);
  });

  it("nudges weakness up when a session is missed", () => {
    const sessions = [
      { plannedDuration: 1, actualDuration: 1, missed: false },
      { plannedDuration: 1, actualDuration: null, missed: true },
    ];
    const updated = updateFactorsFromSessions(neutralTopic, sessions);
    expect(updated.weaknessFactor).toBeGreaterThan(neutralTopic.weaknessFactor);
  });

  it("does not overcorrect from a single outlier (moving average window)", () => {
    // 2 good sessions, 1 bad one -> average should stay near neutral, not spike
    const sessions = [
      { plannedDuration: 1, actualDuration: 1.0, missed: false },
      { plannedDuration: 1, actualDuration: 1.0, missed: false },
      { plannedDuration: 1, actualDuration: 3.0, missed: false }, // one bad day
    ];
    const updated = updateFactorsFromSessions(neutralTopic, sessions);
    // one nudge step at most, never jumps straight to the cap
    expect(updated.difficultyFactor).toBeLessThanOrEqual(
      neutralTopic.difficultyFactor + FACTOR_LIMITS.step
    );
  });

  it("respects the difficulty/weakness caps and floors", () => {
    let t = { ...neutralTopic, difficultyFactor: FACTOR_LIMITS.difficultyMax };
    const overrun = [
      { plannedDuration: 1, actualDuration: 2, missed: false },
      { plannedDuration: 1, actualDuration: 2, missed: false },
      { plannedDuration: 1, actualDuration: 2, missed: false },
    ];
    t = updateFactorsFromSessions(t, overrun);
    expect(t.difficultyFactor).toBeLessThanOrEqual(FACTOR_LIMITS.difficultyMax);
  });
});

describe("Step 2 — allocateSplit", () => {
  it("splits 50/25/15/10", () => {
    const split = allocateSplit(20);
    expect(split.learning).toBe(10);
    expect(split.practice).toBe(5);
    expect(split.revision).toBe(3);
    expect(split.buffer).toBe(2);
  });
});

describe("Step 3 — priorityWeight", () => {
  it("gives higher weight to a topic with a sooner exam", () => {
    const soon = priorityWeight({
      daysUntilExam: 2,
      difficultyFactor: 1,
      weaknessFactor: 1,
      importanceWeight: 1,
      daysSinceLastReview: 5,
    });
    const far = priorityWeight({
      daysUntilExam: 60,
      difficultyFactor: 1,
      weaknessFactor: 1,
      importanceWeight: 1,
      daysSinceLastReview: 5,
    });
    expect(soon).toBeGreaterThan(far);
  });

  it("boosts topics never reviewed vs. recently reviewed (spaced repetition)", () => {
    const neverReviewed = priorityWeight({
      daysUntilExam: 10,
      difficultyFactor: 1,
      weaknessFactor: 1,
      importanceWeight: 1,
      daysSinceLastReview: null,
    });
    const justReviewed = priorityWeight({
      daysUntilExam: 10,
      difficultyFactor: 1,
      weaknessFactor: 1,
      importanceWeight: 1,
      daysSinceLastReview: 0,
    });
    expect(neverReviewed).toBeGreaterThan(justReviewed);
  });
});

describe("Step 3a — mergeSharedTopics (multi-exam conflict handling)", () => {
  it("merges a subject shared by two exams into one topic with summed required_time, tagged per exam", () => {
    const contributions = [
      {
        examId: "jee",
        topicKey: "Physics::Kinematics",
        topic: { baselineEstimatedHours: 10, difficultyFactor: 1.2, weaknessFactor: 1.0, importanceWeight: 1 },
        daysUntilExam: 40,
      },
      {
        examId: "boards",
        topicKey: "Physics::Kinematics",
        topic: { baselineEstimatedHours: 6, difficultyFactor: 1.0, weaknessFactor: 1.0, importanceWeight: 1 },
        daysUntilExam: 20,
      },
    ];
    const merged = mergeSharedTopics(contributions);
    expect(merged).toHaveLength(1);
    expect(merged[0].topicKey).toBe("Physics::Kinematics");
    expect(merged[0].perExam).toHaveLength(2);
    expect(merged[0].totalRequiredTime).toBeCloseTo(12 + 6, 5);
  });

  it("never silently drops the later exam's contribution", () => {
    const contributions = [
      {
        examId: "boards",
        topicKey: "Physics::Kinematics",
        topic: { baselineEstimatedHours: 6, difficultyFactor: 1.0, weaknessFactor: 1.0, importanceWeight: 1 },
        daysUntilExam: 20,
      },
      {
        examId: "jee",
        topicKey: "Physics::Kinematics",
        topic: { baselineEstimatedHours: 10, difficultyFactor: 1.0, weaknessFactor: 1.0, importanceWeight: 1 },
        daysUntilExam: 120,
      },
    ];
    const merged = mergeSharedTopics(contributions);
    const jeeContribution = merged[0].perExam.find((e) => e.examId === "jee");
    expect(jeeContribution).toBeDefined();
    expect(jeeContribution!.requiredTime).toBe(10);
  });
});

describe("Step 4 — feasibility (green/yellow/red), per exam", () => {
  it("is green with comfortable cushion", () => {
    expect(feasibility(10, 40).level).toBe("green");
  });

  it("is yellow when tight but still feasible", () => {
    expect(feasibility(35, 40).level).toBe("yellow");
  });

  it("is red when mathematically infeasible", () => {
    expect(feasibility(80, 40).level).toBe("red");
  });

  it("edge case: zero free time remaining with required time outstanding is red", () => {
    const result = feasibility(5, 0);
    expect(result.level).toBe("red");
  });

  it("edge case: exam tomorrow with hours still required is red, not a crash", () => {
    // 1 day left, only 2 hours available, but 8 hours of required work remain
    const result = feasibility(8, 2);
    expect(result.level).toBe("red");
    expect(Number.isFinite(result.ratio) || result.ratio === Infinity).toBe(true);
  });

  it("two exams sharing a subject can be green for one and red for the other simultaneously", () => {
    const boardsFeasibility = feasibility(6, 30); // plenty of runway
    const jeeFeasibility = feasibility(60, 15); // crunched
    expect(boardsFeasibility.level).toBe("green");
    expect(jeeFeasibility.level).toBe("red");
  });
});

describe("Step 5.A — redistributeShortfall (overloaded week + zero free time edge cases)", () => {
  const futureDays = (overrides: Partial<DaySlot>[]): DaySlot[] =>
    overrides.map((o, i) => ({
      date: `2026-09-0${i + 1}`,
      availableHours: 2,
      plannedHours: 0,
      isPast: false,
      ...o,
    }));

  it("distributes shortfall across least-loaded future days first", () => {
    const days = futureDays([{ plannedHours: 1.5 }, { plannedHours: 0 }, { plannedHours: 0.5 }]);
    const result = redistributeShortfall(2, "Physics::Kinematics", days);
    expect(result.requiresPrompt).toBe(false);
    const totalPlaced = result.updatedTasks.reduce((s, t) => s + t.plannedDuration, 0);
    expect(totalPlaced).toBeCloseTo(2, 5);
  });

  it("edge case: an already-overloaded week cannot silently absorb more and requires a prompt", () => {
    const days = futureDays([{ availableHours: 2, plannedHours: 2 }, { availableHours: 2, plannedHours: 2 }]);
    const result = redistributeShortfall(3, "Chemistry::Organic", days);
    expect(result.requiresPrompt).toBe(true);
  });

  it("edge case: zero free time across all future days requires a prompt, does not throw", () => {
    const days = futureDays([{ availableHours: 0, plannedHours: 0 }, { availableHours: 0, plannedHours: 0 }]);
    expect(() => redistributeShortfall(4, "Bio::Genetics", days)).not.toThrow();
    const result = redistributeShortfall(4, "Bio::Genetics", days);
    expect(result.requiresPrompt).toBe(true);
    expect(result.updatedTasks).toHaveLength(0);
  });

  it("edge case: no future days at all (exam tomorrow, nothing left to redistribute into)", () => {
    const result = redistributeShortfall(2, "Physics::Optics", []);
    expect(result.requiresPrompt).toBe(true);
    expect(result.overloadedDays).toHaveLength(0); // nothing to point to
  });
});

describe("Step 5.B — reallocateFreedTime", () => {
  it("weights freed time toward higher-weakness topics, never prompts", () => {
    const result = reallocateFreedTime(2, [
      { topicKey: "A", weaknessFactor: 1.5 },
      { topicKey: "B", weaknessFactor: 0.5 },
    ]);
    const a = result.find((r) => r.topicKey === "A")!;
    const b = result.find((r) => r.topicKey === "B")!;
    expect(a.extraHours).toBeGreaterThan(b.extraHours);
    expect(a.extraHours + b.extraHours).toBeCloseTo(2, 5);
  });

  it("returns empty array gracefully when there are no candidate topics", () => {
    expect(reallocateFreedTime(2, [])).toEqual([]);
  });
});

describe("Step 5.C — checkManualDrag (3-choice resolution)", () => {
  it("silently allows a drag that doesn't overload or cut into rest", () => {
    const day: DaySlot = { date: "2026-09-01", availableHours: 4, plannedHours: 1, isPast: false };
    const { options } = checkManualDrag(day, 1, 10, 40, 8);
    expect(options).toBeNull();
  });

  it("surfaces exactly the 3 resolution options when the drag overloads the day", () => {
    const day: DaySlot = { date: "2026-09-01", availableHours: 2, plannedHours: 1.5, isPast: false };
    const { options, check } = checkManualDrag(day, 1, 10, 40, 8);
    expect(check.overloaded).toBe(true);
    expect(options).toEqual([
      "MOVE_ONLY_THIS_TASK",
      "REBUILD_WEEK",
      "SHRINK_AND_FOLLOW_UP",
    ]);
  });

  it("surfaces options when a drag would cut into sleep/rest time even without overload", () => {
    const day: DaySlot = { date: "2026-09-01", availableHours: 4, plannedHours: 0, isPast: false };
    const { options, check } = checkManualDrag(day, 1, 10, 40, 5, 7);
    expect(check.cutsIntoRestTime).toBe(true);
    expect(options).not.toBeNull();
  });
});

describe("Manual edit — engine treats manually-edited tasks as fixed", () => {
  it("excludes manually-edited tasks from rebalance candidates", () => {
    const tasks = [
      { id: "1", isManuallyEdited: true },
      { id: "2", isManuallyEdited: false },
    ];
    const result = excludeFixedTasks(tasks);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("2");
  });
});
