import { query, queryOne, newId, withTransaction } from "./db";
import type {
  User,
  Exam,
  Subject,
  ExamSubject,
  Topic,
  StudyTask,
  StudySession,
  Review,
  Availability,
  MockTest,
} from "./types";

const nowIso = () => new Date().toISOString();

// ---------------------------------------------------------------------------
// Row mappers — snake_case DB columns -> camelCase TS types
// ---------------------------------------------------------------------------

function mapUser(r: any): User {
  return {
    id: r.id,
    email: r.email,
    name: r.name,
    isMinor: r.is_minor,
    parentEmail: r.parent_email,
    parentConsentGiven: r.parent_consent_given,
    createdAt: r.created_at.toISOString ? r.created_at.toISOString() : r.created_at,
  };
}
function mapExam(r: any): Exam {
  return {
    id: r.id,
    userId: r.user_id,
    name: r.name,
    date: toDateStr(r.date),
    priority: r.priority,
    targetScore: r.target_score,
    examType: r.exam_type,
    createdAt: toIso(r.created_at),
  };
}
function mapSubject(r: any): Subject {
  return { id: r.id, name: r.name, createdAt: toIso(r.created_at) };
}
function mapExamSubject(r: any): ExamSubject {
  return { id: r.id, examId: r.exam_id, subjectId: r.subject_id, weightage: Number(r.weightage) };
}
function mapTopic(r: any): Topic {
  return {
    id: r.id,
    subjectId: r.subject_id,
    chapter: r.chapter,
    baselineEstimatedHours: Number(r.baseline_estimated_hours),
    difficultyFactor: Number(r.difficulty_factor),
    weaknessFactor: Number(r.weakness_factor),
    mastery: Number(r.mastery),
    importanceWeight: Number(r.importance_weight),
    createdAt: toIso(r.created_at),
  };
}
function mapTask(r: any, examTagIds: string[] = []): StudyTask {
  return {
    id: r.id,
    topicId: r.topic_id,
    examId: r.exam_id,
    examTagIds,
    taskType: r.task_type,
    plannedDuration: Number(r.planned_duration),
    scheduledDay: toDateStr(r.scheduled_day),
    scheduledStart: r.scheduled_start,
    deadline: r.deadline ? toDateStr(r.deadline) : null,
    status: r.status,
    isManuallyEdited: r.is_manually_edited,
    createdAt: toIso(r.created_at),
    updatedAt: toIso(r.updated_at),
  };
}
function mapSession(r: any): StudySession {
  return {
    id: r.id,
    taskId: r.task_id,
    startTime: r.start_time ? toIso(r.start_time) : null,
    endTime: r.end_time ? toIso(r.end_time) : null,
    plannedDuration: Number(r.planned_duration),
    actualDuration: r.actual_duration == null ? null : Number(r.actual_duration),
    focusScore: r.focus_score == null ? null : Number(r.focus_score),
    createdAt: toIso(r.created_at),
  };
}
function mapAvailability(r: any): Availability {
  return {
    id: r.id,
    userId: r.user_id,
    day: toDateStr(r.day),
    collegeHours: Number(r.college_hours),
    sleepHours: Number(r.sleep_hours),
    commuteHours: Number(r.commute_hours),
    freeHours: Number(r.free_hours),
  };
}
function mapMockTest(r: any, subjectScores: { subjectId: string; obtained: number; max: number }[]): MockTest {
  return {
    id: r.id,
    userId: r.user_id,
    examId: r.exam_id,
    name: r.name,
    date: toDateStr(r.date),
    subjectScores,
    createdAt: toIso(r.created_at),
  };
}

function toIso(v: any): string {
  return v instanceof Date ? v.toISOString() : new Date(v).toISOString();
}
function toDateStr(v: any): string {
  if (typeof v === "string") return v.slice(0, 10);
  return v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
}

// ---------------------------------------------------------------------------
// Users + OTP auth
// ---------------------------------------------------------------------------

export async function requestOtp(
  email: string,
  purpose: "login" | "parent_consent" = "login"
): Promise<{ devCode: string }> {
  // Fixed dev code by default. Set RESEND_API_KEY to send a real, random
  // code via Resend instead — see emailProvider.ts.
  const { sendOtp } = await import("./emailProvider");
  const code = await sendOtp(email, purpose);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  await query(
    `insert into otps (email, purpose, code, expires_at) values ($1,$2,$3,$4)
     on conflict (email, purpose) do update set code = $3, expires_at = $4`,
    [email, purpose, code, expiresAt]
  );
  return { devCode: code };
}

export async function verifyOtp(
  email: string,
  code: string,
  purpose: "login" | "parent_consent" = "login"
): Promise<User | null> {
  const entry = await queryOne<any>(
    `select * from otps where email=$1 and purpose=$2`,
    [email, purpose]
  );
  if (!entry) return null;
  if (entry.code !== code) return null;
  if (new Date(entry.expires_at).getTime() < Date.now()) return null;

  await query(`delete from otps where email=$1 and purpose=$2`, [email, purpose]);

  if (purpose === "parent_consent") return null;

  let row = await queryOne<any>(`select * from users where email=$1`, [email]);
  if (!row) {
    const id = newId("user");
    row = await queryOne<any>(
      `insert into users (id, email) values ($1,$2) returning *`,
      [id, email]
    );
  }
  return mapUser(row);
}

export async function requestParentConsent(studentUserId: string): Promise<{ devCode: string } | null> {
  const user = await getUser(studentUserId);
  if (!user || !user.parentEmail) return null;
  return requestOtp(user.parentEmail, "parent_consent");
}

export async function verifyParentConsent(studentUserId: string, code: string): Promise<User | null> {
  const user = await getUser(studentUserId);
  if (!user || !user.parentEmail) return null;

  const entry = await queryOne<any>(
    `select * from otps where email=$1 and purpose='parent_consent'`,
    [user.parentEmail]
  );
  if (!entry || entry.code !== code) return null;
  if (new Date(entry.expires_at).getTime() < Date.now()) return null;

  await query(`delete from otps where email=$1 and purpose='parent_consent'`, [user.parentEmail]);
  const updated = await queryOne<any>(
    `update users set parent_consent_given = true where id=$1 returning *`,
    [studentUserId]
  );
  return updated ? mapUser(updated) : null;
}

export async function getUser(userId: string): Promise<User | null> {
  const row = await queryOne<any>(`select * from users where id=$1`, [userId]);
  return row ? mapUser(row) : null;
}

export async function updateUser(userId: string, patch: Partial<User>): Promise<User | null> {
  const current = await getUser(userId);
  if (!current) return null;
  const row = await queryOne<any>(
    `update users set name=$2, is_minor=$3, parent_email=$4 where id=$1 returning *`,
    [
      userId,
      patch.name ?? current.name,
      patch.isMinor ?? current.isMinor,
      patch.parentEmail ?? current.parentEmail,
    ]
  );
  return row ? mapUser(row) : null;
}

// ---------------------------------------------------------------------------
// Exams
// ---------------------------------------------------------------------------

export async function createExam(input: {
  userId: string;
  name: string;
  date: string;
  priority?: number;
  targetScore?: string | null;
  examType?: string | null;
}): Promise<Exam> {
  const id = newId("exam");
  const row = await queryOne<any>(
    `insert into exams (id, user_id, name, date, priority, target_score, exam_type)
     values ($1,$2,$3,$4,$5,$6,$7) returning *`,
    [id, input.userId, input.name, input.date, input.priority ?? 1, input.targetScore ?? null, input.examType ?? null]
  );
  return mapExam(row);
}

export async function listExams(userId: string): Promise<Exam[]> {
  const rows = await query<any>(`select * from exams where user_id=$1 order by date asc`, [userId]);
  return rows.map(mapExam);
}

export async function getExam(examId: string): Promise<Exam | null> {
  const row = await queryOne<any>(`select * from exams where id=$1`, [examId]);
  return row ? mapExam(row) : null;
}

export async function updateExam(
  examId: string,
  patch: Partial<{ name: string; date: string; priority: number; targetScore: string | null; examType: string | null }>
): Promise<Exam | null> {
  const fields: string[] = [];
  const vals: any[] = [examId];
  let idx = 2;
  if (patch.name !== undefined) { fields.push(`name = $${idx++}`); vals.push(patch.name); }
  if (patch.date !== undefined) { fields.push(`date = $${idx++}`); vals.push(patch.date); }
  if (patch.priority !== undefined) { fields.push(`priority = $${idx++}`); vals.push(patch.priority); }
  if (patch.targetScore !== undefined) { fields.push(`target_score = $${idx++}`); vals.push(patch.targetScore); }
  if (patch.examType !== undefined) { fields.push(`exam_type = $${idx++}`); vals.push(patch.examType); }
  if (fields.length === 0) return getExam(examId);
  const row = await queryOne<any>(
    `update exams set ${fields.join(", ")} where id = $1 returning *`,
    vals
  );
  return row ? mapExam(row) : null;
}

/** Batched — one query for many exam IDs instead of one query each. */
export async function listExamsByIds(examIds: string[]): Promise<Map<string, Exam>> {
  const ids = Array.from(new Set(examIds.filter(Boolean)));
  if (ids.length === 0) return new Map();
  const rows = await query<any>(`select * from exams where id = any($1)`, [ids]);
  return new Map(rows.map((r) => [r.id, mapExam(r)]));
}

export async function deleteExam(examId: string): Promise<void> {
  await withTransaction(async (client) => {
    // 1. Delete all tasks linked to this exam
    await client.query(
      `delete from study_tasks where exam_id = $1 or id in (select study_task_id from study_task_exams where exam_id = $1)`,
      [examId]
    );
    // 2. Delete mock tests for this exam (scores will cascade)
    await client.query(`delete from mock_tests where exam_id = $1`, [examId]);
    // 3. Delete exam topic overrides
    await client.query(`delete from exam_topic_overrides where exam_id = $1`, [examId]);
    // 4. Delete exam subjects links
    await client.query(`delete from exam_subjects where exam_id = $1`, [examId]);
    // 5. Delete the exam
    await client.query(`delete from exams where id = $1`, [examId]);
  });
}

// ---------------------------------------------------------------------------
// Subjects + Topics
// ---------------------------------------------------------------------------

export async function getOrCreateSubject(name: string): Promise<Subject> {
  const trimmed = name.trim();
  const existing = await queryOne<any>(
    `select * from subjects where lower(name)=lower($1)`,
    [trimmed]
  );
  if (existing) return mapSubject(existing);
  const id = newId("subj");
  const row = await queryOne<any>(
    `insert into subjects (id, name) values ($1,$2) returning *`,
    [id, trimmed]
  );
  return mapSubject(row);
}

export async function linkExamSubject(
  examId: string,
  subjectId: string,
  weightage = 1.0
): Promise<ExamSubject> {
  const row = await queryOne<any>(
    `insert into exam_subjects (id, exam_id, subject_id, weightage)
     values ($1,$2,$3,$4)
     on conflict (exam_id, subject_id) do update set weightage=$4
     returning *`,
    [newId("exsub"), examId, subjectId, weightage]
  );
  return mapExamSubject(row);
}

export async function listSubjectsForExam(examId: string): Promise<Subject[]> {
  const rows = await query<any>(
    `select s.* from subjects s
     join exam_subjects es on es.subject_id = s.id
     where es.exam_id = $1`,
    [examId]
  );
  return rows.map(mapSubject);
}

export async function getSubjectById(subjectId: string): Promise<Subject | null> {
  const row = await queryOne<any>(`select * from subjects where id=$1`, [subjectId]);
  return row ? mapSubject(row) : null;
}

/** Batched — one query for many subject IDs instead of one query each. */
export async function listSubjectsByIds(subjectIds: string[]): Promise<Map<string, Subject>> {
  const ids = Array.from(new Set(subjectIds.filter(Boolean)));
  if (ids.length === 0) return new Map();
  const rows = await query<any>(`select * from subjects where id = any($1)`, [ids]);
  return new Map(rows.map((r) => [r.id, mapSubject(r)]));
}

export async function getExamSubjectWeightage(examId: string, subjectId: string): Promise<number> {
  const row = await queryOne<any>(
    `select weightage from exam_subjects where exam_id=$1 and subject_id=$2`,
    [examId, subjectId]
  );
  return row ? Number(row.weightage) : 1.0;
}

/** Batched version — one query per exam instead of one per topic. */
export async function listExamSubjectWeightages(examId: string): Promise<Map<string, number>> {
  const rows = await query<any>(`select subject_id, weightage from exam_subjects where exam_id=$1`, [examId]);
  return new Map(rows.map((r) => [r.subject_id, Number(r.weightage)]));
}

export async function getOrCreateTopic(input: {
  subjectId: string;
  chapter: string;
  baselineEstimatedHours?: number;
  importanceWeight?: number;
}): Promise<Topic> {
  const chapter = input.chapter.trim();
  const existing = await queryOne<any>(
    `select * from topics where subject_id=$1 and lower(chapter)=lower($2)`,
    [input.subjectId, chapter]
  );
  if (existing) return mapTopic(existing);
  const row = await queryOne<any>(
    `insert into topics (id, subject_id, chapter, baseline_estimated_hours, importance_weight)
     values ($1,$2,$3,$4,$5) returning *`,
    [newId("topic"), input.subjectId, chapter, input.baselineEstimatedHours ?? 2, input.importanceWeight ?? 1.0]
  );
  return mapTopic(row);
}

export async function listTopicsForSubjects(subjectIds: string[]): Promise<Topic[]> {
  if (subjectIds.length === 0) return [];
  const rows = await query<any>(`select * from topics where subject_id = any($1)`, [subjectIds]);
  return rows.map(mapTopic);
}

export async function updateTopic(topicId: string, patch: Partial<Topic>): Promise<Topic | null> {
  const current = await getTopic(topicId);
  if (!current) return null;
  const row = await queryOne<any>(
    `update topics set difficulty_factor=$2, weakness_factor=$3, mastery=$4 where id=$1 returning *`,
    [
      topicId,
      patch.difficultyFactor ?? current.difficultyFactor,
      patch.weaknessFactor ?? current.weaknessFactor,
      patch.mastery ?? current.mastery,
    ]
  );
  return row ? mapTopic(row) : null;
}

export async function updateTopicDetails(
  topicId: string,
  patch: { chapter?: string; baselineEstimatedHours?: number; importanceWeight?: number }
): Promise<Topic | null> {
  const current = await getTopic(topicId);
  if (!current) return null;
  const row = await queryOne<any>(
    `update topics set chapter=$2, baseline_estimated_hours=$3, importance_weight=$4 where id=$1 returning *`,
    [
      topicId,
      patch.chapter ?? current.chapter,
      patch.baselineEstimatedHours ?? current.baselineEstimatedHours,
      patch.importanceWeight ?? current.importanceWeight,
    ]
  );
  return row ? mapTopic(row) : null;
}

export async function deleteTopic(topicId: string): Promise<void> {
  await withTransaction(async (client) => {
    await client.query(`delete from study_tasks where topic_id = $1`, [topicId]);
    await client.query(`delete from exam_topic_overrides where topic_id = $1`, [topicId]);
    await client.query(`delete from topics where id = $1`, [topicId]);
  });
}

export async function getTopic(topicId: string): Promise<Topic | null> {
  const row = await queryOne<any>(`select * from topics where id=$1`, [topicId]);
  return row ? mapTopic(row) : null;
}

/** Batched — one query for many topic IDs instead of one query each. */
export async function listTopicsByIds(topicIds: string[]): Promise<Map<string, Topic>> {
  const ids = Array.from(new Set(topicIds.filter(Boolean)));
  if (ids.length === 0) return new Map();
  const rows = await query<any>(`select * from topics where id = any($1)`, [ids]);
  return new Map(rows.map((r) => [r.id, mapTopic(r)]));
}

// Per-exam topic depth override (Phase 1/2 gap fix — Section 3a note that
// JEE Physics depth != board Physics depth for a shared subject).
export async function setExamTopicOverride(
  examId: string,
  topicId: string,
  baselineEstimatedHours: number
): Promise<void> {
  await query(
    `insert into exam_topic_overrides (id, exam_id, topic_id, baseline_estimated_hours)
     values ($1,$2,$3,$4)
     on conflict (exam_id, topic_id) do update set baseline_estimated_hours=$4`,
    [newId("override"), examId, topicId, baselineEstimatedHours]
  );
}

export async function getExamTopicOverride(examId: string, topicId: string): Promise<number | null> {
  const row = await queryOne<any>(
    `select baseline_estimated_hours from exam_topic_overrides where exam_id=$1 and topic_id=$2`,
    [examId, topicId]
  );
  return row ? Number(row.baseline_estimated_hours) : null;
}

/** Batched version — one query per exam instead of one per topic. */
export async function listExamTopicOverrides(examId: string): Promise<Map<string, number>> {
  const rows = await query<any>(
    `select topic_id, baseline_estimated_hours from exam_topic_overrides where exam_id=$1`,
    [examId]
  );
  return new Map(rows.map((r) => [r.topic_id, Number(r.baseline_estimated_hours)]));
}

// Returns a topic with baselineEstimatedHours resolved for a specific exam
// (override if one exists for that exam, else the topic's own default).
export async function getTopicForExam(topicId: string, examId: string): Promise<Topic | null> {
  const topic = await getTopic(topicId);
  if (!topic) return null;
  const override = await getExamTopicOverride(examId, topicId);
  return override != null ? { ...topic, baselineEstimatedHours: override } : topic;
}

// ---------------------------------------------------------------------------
// Study tasks
// ---------------------------------------------------------------------------

async function tagsForTask(taskId: string): Promise<string[]> {
  const rows = await query<any>(`select exam_id from study_task_exams where study_task_id=$1`, [taskId]);
  return rows.map((r) => r.exam_id);
}

export async function createTask(input: Omit<StudyTask, "id" | "createdAt" | "updatedAt">): Promise<StudyTask> {
  const id = newId("task");
  const row = await queryOne<any>(
    `insert into study_tasks
       (id, topic_id, exam_id, task_type, planned_duration, scheduled_day, scheduled_start, deadline, status, is_manually_edited)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`,
    [
      id,
      input.topicId,
      input.examId,
      input.taskType,
      input.plannedDuration,
      input.scheduledDay,
      input.scheduledStart,
      input.deadline,
      input.status,
      input.isManuallyEdited,
    ]
  );
  for (const examId of input.examTagIds ?? []) {
    await query(
      `insert into study_task_exams (id, study_task_id, exam_id) values ($1,$2,$3)
       on conflict do nothing`,
      [newId("ste"), id, examId]
    );
  }
  return mapTask(row, input.examTagIds ?? []);
}

export async function listTasksForUser(userId: string): Promise<StudyTask[]> {
  const rows = await query<any>(
    `select t.* from study_tasks t
     join exams e on e.id = t.exam_id
     where e.user_id = $1`,
    [userId]
  );
  return attachTags(rows);
}

export async function listTasksForExam(examId: string): Promise<StudyTask[]> {
  const rows = await query<any>(
    `select distinct t.* from study_tasks t
     left join study_task_exams ste on ste.study_task_id = t.id
     where t.exam_id = $1 or ste.exam_id = $1`,
    [examId]
  );
  return attachTags(rows);
}

async function attachTags(rows: any[]): Promise<StudyTask[]> {
  if (rows.length === 0) return [];
  const taskIds = rows.map((r) => r.id);
  const tagRows = await query<any>(
    `select study_task_id, exam_id from study_task_exams where study_task_id = any($1)`,
    [taskIds]
  );
  const tagsByTask = new Map<string, string[]>();
  for (const t of tagRows) {
    const list = tagsByTask.get(t.study_task_id) ?? [];
    list.push(t.exam_id);
    tagsByTask.set(t.study_task_id, list);
  }
  return rows.map((r) => mapTask(r, tagsByTask.get(r.id) ?? []));
}

export async function verifyTaskOwner(taskId: string, userId: string): Promise<boolean> {
  const row = await queryOne<any>(
    `select t.id from study_tasks t
     join exams e on e.id = t.exam_id
     where t.id = $1 and e.user_id = $2`,
    [taskId, userId]
  );
  return !!row;
}

export async function verifyExamOwner(examId: string, userId: string): Promise<boolean> {
  const row = await queryOne<any>(
    `select id from exams where id = $1 and user_id = $2`,
    [examId, userId]
  );
  return !!row;
}

export async function getTask(taskId: string): Promise<StudyTask | null> {
  const row = await queryOne<any>(`select * from study_tasks where id=$1`, [taskId]);
  if (!row) return null;
  return mapTask(row, await tagsForTask(taskId));
}

export async function updateTask(taskId: string, patch: Partial<StudyTask>): Promise<StudyTask | null> {
  const current = await getTask(taskId);
  if (!current) return null;
  const row = await queryOne<any>(
    `update study_tasks set
       planned_duration=$2, scheduled_day=$3, task_type=$4, status=$5, is_manually_edited=$6, updated_at=now()
     where id=$1 returning *`,
    [
      taskId,
      patch.plannedDuration ?? current.plannedDuration,
      patch.scheduledDay ?? current.scheduledDay,
      patch.taskType ?? current.taskType,
      patch.status ?? current.status,
      patch.isManuallyEdited ?? current.isManuallyEdited,
    ]
  );
  return row ? mapTask(row, await tagsForTask(taskId)) : null;
}

export async function deleteTask(taskId: string): Promise<void> {
  await query(`delete from study_tasks where id=$1`, [taskId]);
}

// ---------------------------------------------------------------------------
// Study sessions
// ---------------------------------------------------------------------------

export async function createSession(input: Omit<StudySession, "id" | "createdAt">): Promise<StudySession> {
  const row = await queryOne<any>(
    `insert into study_sessions (id, task_id, start_time, end_time, planned_duration, actual_duration, focus_score)
     values ($1,$2,$3,$4,$5,$6,$7) returning *`,
    [newId("sess"), input.taskId, input.startTime, input.endTime, input.plannedDuration, input.actualDuration, input.focusScore]
  );
  return mapSession(row);
}

export async function listSessionsForTopic(topicId: string): Promise<StudySession[]> {
  const rows = await query<any>(
    `select s.* from study_sessions s
     join study_tasks t on t.id = s.task_id
     where t.topic_id = $1
     order by s.created_at asc`,
    [topicId]
  );
  return rows.map(mapSession);
}

/** Batched version — one query for many topics, grouped in JS. Used by the
 * scheduling loop, which previously called listSessionsForTopic once per
 * topic (N+1 — the dominant cost of a full-plan generation over a real
 * network-latency database like Supabase, not a local one). */
export async function listSessionsForTopics(topicIds: string[]): Promise<Map<string, StudySession[]>> {
  const map = new Map<string, StudySession[]>();
  if (topicIds.length === 0) return map;
  const rows = await query<any>(
    `select s.*, t.topic_id as _topic_id from study_sessions s
     join study_tasks t on t.id = s.task_id
     where t.topic_id = any($1)
     order by s.created_at asc`,
    [topicIds]
  );
  for (const r of rows) {
    const list = map.get(r._topic_id) ?? [];
    list.push(mapSession(r));
    map.set(r._topic_id, list);
  }
  return map;
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export async function listReviewsForTopic(topicId: string): Promise<Review[]> {
  const rows = await query<any>(`select * from reviews where topic_id=$1`, [topicId]);
  return rows.map((r) => ({
    id: r.id,
    topicId: r.topic_id,
    reviewDate: toIso(r.review_date),
    quizScore: r.quiz_score == null ? null : Number(r.quiz_score),
    confidence: r.confidence == null ? null : Number(r.confidence),
  }));
}

export async function createReview(input: {
  topicId: string;
  quizScore: number | null;
  confidence: number | null;
}): Promise<Review> {
  const row = await queryOne<any>(
    `insert into reviews (id, topic_id, quiz_score, confidence) values ($1,$2,$3,$4) returning *`,
    [newId("review"), input.topicId, input.quizScore, input.confidence]
  );
  return {
    id: row.id,
    topicId: row.topic_id,
    reviewDate: toIso(row.review_date),
    quizScore: row.quiz_score == null ? null : Number(row.quiz_score),
    confidence: row.confidence == null ? null : Number(row.confidence),
  };
}

// ---------------------------------------------------------------------------
// Mock tests
// ---------------------------------------------------------------------------

export async function createMockTest(input: Omit<MockTest, "id" | "createdAt">): Promise<MockTest> {
  const id = newId("mock");
  const row = await queryOne<any>(
    `insert into mock_tests (id, user_id, exam_id, name, date) values ($1,$2,$3,$4,$5) returning *`,
    [id, input.userId, input.examId, input.name, input.date]
  );
  for (const s of input.subjectScores) {
    await query(
      `insert into mock_test_scores (id, mock_test_id, subject_id, obtained, max) values ($1,$2,$3,$4,$5)`,
      [newId("mts"), id, s.subjectId, s.obtained, s.max]
    );
  }
  return mapMockTest(row, input.subjectScores);
}

export async function listMockTests(userId: string, examId?: string): Promise<MockTest[]> {
  const rows = examId
    ? await query<any>(`select * from mock_tests where user_id=$1 and exam_id=$2 order by date desc`, [userId, examId])
    : await query<any>(`select * from mock_tests where user_id=$1 order by date desc`, [userId]);

  const out: MockTest[] = [];
  for (const r of rows) {
    const scores = await query<any>(
      `select subject_id, obtained, max from mock_test_scores where mock_test_id=$1`,
      [r.id]
    );
    out.push(
      mapMockTest(
        r,
        scores.map((s) => ({ subjectId: s.subject_id, obtained: Number(s.obtained), max: Number(s.max) }))
      )
    );
  }
  return out;
}

// ---------------------------------------------------------------------------
// AI cost control — per-user, per-feature, per-day rate limit
// ---------------------------------------------------------------------------

const AI_DAILY_LIMITS: Record<string, number> = {
  syllabus_extract: 10,
  quiz_generate: 30,
};

export async function checkAndConsumeAiQuota(
  userId: string,
  feature: keyof typeof AI_DAILY_LIMITS
): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  const limit = AI_DAILY_LIMITS[feature];
  const day = new Date().toISOString().slice(0, 10);

  const row = await queryOne<any>(
    `insert into ai_usage (user_id, feature, day, count) values ($1,$2,$3,1)
     on conflict (user_id, feature, day) do update set count = ai_usage.count + 1
     where ai_usage.count < $4
     returning count`,
    [userId, feature, day, limit]
  );

  if (!row) return { allowed: false, remaining: 0, limit };
  return { allowed: true, remaining: limit - Number(row.count), limit };
}

// ---------------------------------------------------------------------------
// Availability
// ---------------------------------------------------------------------------

export async function upsertAvailability(input: Availability): Promise<Availability> {
  const row = await queryOne<any>(
    `insert into availability (id, user_id, day, college_hours, sleep_hours, commute_hours, free_hours)
     values ($1,$2,$3,$4,$5,$6,$7)
     on conflict (user_id, day) do update set
       college_hours=$4, sleep_hours=$5, commute_hours=$6, free_hours=$7
     returning *`,
    [newId("avail"), input.userId, input.day, input.collegeHours, input.sleepHours, input.commuteHours, input.freeHours]
  );
  return mapAvailability(row);
}

export async function listAvailability(userId: string): Promise<Availability[]> {
  const rows = await query<any>(`select * from availability where user_id=$1 order by day asc`, [userId]);
  return rows.map(mapAvailability);
}

export async function getAvailabilityForDay(userId: string, day: string): Promise<Availability | null> {
  const row = await queryOne<any>(`select * from availability where user_id=$1 and day=$2`, [userId, day]);
  return row ? mapAvailability(row) : null;
}

export async function getAvailabilityForDays(
  userId: string,
  days: string[]
): Promise<Map<string, Availability>> {
  if (days.length === 0) return new Map();
  const rows = await query<any>(
    `select * from availability where user_id=$1 and day = any($2)`,
    [userId, days]
  );
  const map = new Map<string, Availability>();
  for (const r of rows) {
    const a = mapAvailability(r);
    map.set(a.day, a);
  }
  return map;
}

export async function listUsersWithPendingTasksToday(): Promise<
  { userId: string; taskCount: number }[]
> {
  const today = new Date().toISOString().slice(0, 10);
  const rows = await query<any>(
    `select e.user_id as user_id, count(*)::int as task_count
     from study_tasks t
     join exams e on e.id = t.exam_id
     where t.scheduled_day = $1 and t.status = 'PENDING'
     group by e.user_id`,
    [today]
  );
  return rows.map((r) => ({ userId: r.user_id, taskCount: r.task_count }));
}

// ---------------------------------------------------------------------------
// Push subscriptions (Phase 3 — web push)
// ---------------------------------------------------------------------------

export async function savePushSubscription(input: {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<void> {
  await query(
    `insert into push_subscriptions (id, user_id, endpoint, p256dh, auth)
     values ($1,$2,$3,$4,$5)
     on conflict (endpoint) do update set p256dh=$4, auth=$5`,
    [newId("push"), input.userId, input.endpoint, input.p256dh, input.auth]
  );
}

export async function listPushSubscriptions(userId: string): Promise<{ endpoint: string; p256dh: string; auth: string }[]> {
  return query(`select endpoint, p256dh, auth from push_subscriptions where user_id=$1`, [userId]);
}

export async function deletePushSubscription(endpoint: string): Promise<void> {
  await query(`delete from push_subscriptions where endpoint=$1`, [endpoint]);
}

export async function getUserGamificationStats(userId: string): Promise<{
  streakDays: number;
  completedTasksCount: number;
  totalHoursStudied: number;
  badges: { id: string; title: string; desc: string; icon: string }[];
}> {
  const tasks = await listTasksForUser(userId);
  const doneTasks = tasks.filter((t) => t.status === "DONE");

  const totalHoursStudied = doneTasks.reduce((acc, t) => acc + (t.plannedDuration || 0), 0);
  const dates = Array.from(new Set(doneTasks.map((t) => t.scheduledDay))).sort().reverse();
  const todayIso = new Date().toISOString().slice(0, 10);
  const yesterdayIso = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  let streak = 0;
  let checkDate = dates.includes(todayIso)
    ? new Date(todayIso)
    : dates.includes(yesterdayIso)
    ? new Date(yesterdayIso)
    : null;

  if (checkDate) {
    while (true) {
      const iso = checkDate.toISOString().slice(0, 10);
      if (dates.includes(iso)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  }

  const badges = [];
  if (doneTasks.length >= 1) {
    badges.push({ id: "first_task", title: "First Step", desc: "Completed your first study task!", icon: "🎯" });
  }
  if (streak >= 3) {
    badges.push({ id: "streak_3", title: "Consistency Champion", desc: "3-day study streak unlocked!", icon: "🔥" });
  }
  if (streak >= 7) {
    badges.push({ id: "streak_7", title: "Unstoppable", desc: "7-day study streak unlocked!", icon: "⚡" });
  }
  if (doneTasks.length >= 10) {
    badges.push({ id: "tasks_10", title: "Task Titan", desc: "10+ tasks completed!", icon: "🏆" });
  }
  if (doneTasks.some((t) => t.taskType === "REVISION")) {
    badges.push({ id: "revision_master", title: "Revision Master", desc: "Completed a revision session!", icon: "⭐" });
  }

  return {
    streakDays: streak,
    completedTasksCount: doneTasks.length,
    totalHoursStudied: Math.round(totalHoursStudied * 10) / 10,
    badges,
  };
}
