async function call(method: string, url: string, body?: unknown, timeoutMs = 30000) {
  const controller = new AbortController();
  // Belt-and-suspenders alongside the server-side DB timeout in db.ts —
  // if a request somehow still hangs (e.g. the underlying network issue
  // that causes a hung DB connection also delays the response itself),
  // this guarantees the UI shows a real error instead of a loading
  // spinner with no feedback forever. Slow-but-legitimate operations
  // (full-plan generation) get a longer allowance via timeoutMs — see
  // their call sites in this file.
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  } catch (err: any) {
    if (err.name === "AbortError") {
      throw new Error(
        "This is taking much longer than expected. If you're using Supabase, this usually means " +
          "either (1) your project auto-paused from inactivity — open your Supabase dashboard to " +
          "wake it up, then try again, or (2) DATABASE_URL is using the direct connection string " +
          "instead of 'Connection pooling'. Check both before assuming something's broken."
      );
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  requestOtp: (email: string) => call("POST", "/api/auth/request-otp", { email }),
  verifyOtp: (email: string, code: string) =>
    call("POST", "/api/auth/verify-otp", { email, code }),
  logout: () => call("POST", "/api/auth/logout"),
  me: () => call("GET", "/api/me"),
  updateMe: (patch: any) => call("PATCH", "/api/me", patch),
  requestParentConsent: () => call("POST", "/api/auth/request-parent-consent"),
  verifyParentConsent: (code: string) => call("POST", "/api/auth/verify-parent-consent", { code }),

  listExamPresets: () => call("GET", "/api/exam-presets"),
  getExamPreset: (key: string) => call("GET", `/api/exam-presets/${key}`),

  createExam: (payload: any) => call("POST", "/api/exams", payload),
  updateExam: (id: string, patch: any) => call("PATCH", `/api/exams/${id}`, patch),
  listExams: () => call("GET", "/api/exams"),
  deleteExam: (id: string) => call("DELETE", `/api/exams/${id}`),

  extractSyllabus: (payload: any) => call("POST", "/api/syllabus/extract", payload),

  getAvailability: () => call("GET", "/api/availability"),
  setAvailability: (entries: any) => call("POST", "/api/availability", entries),

  generateWeek: (weekStart: string) =>
    call("POST", "/api/schedule/generate", { weekStart }),
  generateFullPlan: (examId?: string) =>
    // Longer timeout (2 min) — this genuinely schedules months of work in
    // one request, unlike everything else the app does. 30s isn't enough
    // even when nothing is wrong.
    call("POST", "/api/schedule/generate", { mode: "full", examId }, 120000),

  listTasks: () => call("GET", "/api/tasks"),
  createTask: (payload: any) => call("POST", "/api/tasks", payload),
  patchTask: (id: string, payload: any) => call("PATCH", `/api/tasks/${id}`, payload),
  deleteTask: (id: string) => call("DELETE", `/api/tasks/${id}`),
  completeTask: (id: string, actualDuration: number, quiz?: { quizScore: number; confidence: number }) =>
    call("POST", `/api/tasks/${id}/complete`, { actualDuration, ...quiz }),
  generateQuiz: (taskId: string) => call("POST", `/api/tasks/${taskId}/quiz`),
  missTask: (id: string) => call("POST", `/api/tasks/${id}/miss`),
  dragTask: (id: string, targetDay: string) =>
    call("POST", `/api/tasks/${id}/drag`, { targetDay }),
  resolveTask: (id: string, targetDay: string, choice: string) =>
    call("POST", `/api/tasks/${id}/resolve`, { targetDay, choice }),

  progress: () => call("GET", "/api/progress"),

  listMockTests: (examId?: string) =>
    call("GET", `/api/mock-tests${examId ? `?examId=${examId}` : ""}`),
  createMockTest: (payload: any) => call("POST", "/api/mock-tests", payload),
};
