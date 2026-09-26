// Domain types — mirrors prisma/schema.prisma field-for-field so the JSON
// store used in local dev can be swapped for the Postgres/Prisma client
// later without reshaping data. See README "Moving to production".

export type TaskType = "LEARNING" | "PRACTICE" | "REVISION" | "BUFFER";
export type TaskStatus = "PENDING" | "IN_PROGRESS" | "DONE" | "MISSED";
export type FeasibilityLevel = "green" | "yellow" | "red";

export interface User {
  id: string;
  email: string;
  name: string | null;
  isMinor: boolean;
  parentEmail: string | null;
  parentConsentGiven: boolean;
  createdAt: string;
}

export interface Exam {
  id: string;
  userId: string;
  name: string;
  date: string; // ISO date
  priority: number;
  targetScore: string | null;
  examType: string | null; // preset key, e.g. "JEE_MAIN" — null for custom exams
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  createdAt: string;
}

export interface ExamSubject {
  id: string;
  examId: string;
  subjectId: string;
  weightage: number;
}

export interface Topic {
  id: string;
  subjectId: string;
  chapter: string;
  baselineEstimatedHours: number;
  difficultyFactor: number;
  weaknessFactor: number;
  mastery: number;
  importanceWeight: number;
  createdAt: string;
}

export interface StudyTask {
  id: string;
  topicId: string;
  examId: string | null;
  examTagIds: string[]; // exam ids this task counts toward (Step 3a)
  taskType: TaskType;
  plannedDuration: number;
  scheduledDay: string; // ISO date, no time
  scheduledStart: string | null;
  deadline: string | null;
  status: TaskStatus;
  isManuallyEdited: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudySession {
  id: string;
  taskId: string;
  startTime: string | null;
  endTime: string | null;
  plannedDuration: number;
  actualDuration: number | null;
  focusScore: number | null;
  createdAt: string;
}

export interface Review {
  id: string;
  topicId: string;
  reviewDate: string;
  quizScore: number | null;
  confidence: number | null;
}

export interface MockTest {
  id: string;
  userId: string;
  examId: string;
  name: string;
  date: string; // ISO date
  subjectScores: { subjectId: string; obtained: number; max: number }[];
  createdAt: string;
}

export interface Availability {
  id: string;
  userId: string;
  day: string; // ISO date
  collegeHours: number;
  sleepHours: number;
  commuteHours: number;
  freeHours: number;
}
