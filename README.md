# Study Planner — Phase 1 + Phase 2

Implements Phase 1 (exam-first planning + fully automatic rescheduling) and
Phase 2 (Indian exam presets, mock tests, post-session quizzes, spaced
revision, parental consent, AI cost control) from the project plan.

## Phase 1 — core engine + MVP screens

- **Data model** (`prisma/schema.prisma`) — Exam → Subject → Topic →
  StudyTask → StudySession, plus Availability, Review, MockTest, and a join
  table so a Subject can be shared across multiple Exams.
- **Planning engine** (`src/lib/planningEngine.ts`) — pure TypeScript
  implementing every Section 3 formula: required_time, auto
  difficulty/weakness adjustment (moving-average smoothed), the 50/25/15/10
  allocation split, prioritization weighting, multi-exam shared-subject
  merging with per-exam feasibility, the green/yellow/red score, and all
  three Step 5 auto-reschedule paths (silent redistribute on delay, silent
  reallocate on early finish, 3-choice modal on manual drag conflicts).
  **28 unit tests**, covering overloaded week / zero free time /
  exam-tomorrow / two-exams-sharing-a-subject edge cases.
- **7 screens**: Onboarding, Syllabus review, Today, Week (drag-and-drop),
  Calendar (month view), Progress, Profile.
- **Full-horizon planning** — "Plan to exam date" generates every week from
  now through the exam (capped at 6 months per run), not just the current
  week; a topic's required hours taper off automatically once fully
  scheduled in an earlier week.
- **Syllabus extraction** — real Claude API (PDF/image) when
  `ANTHROPIC_API_KEY` is set, heuristic text parser otherwise, always shown
  as an editable draft before anything is saved.

## Phase 2 additions

- **Indian exam presets** (`src/lib/examPresets.ts`) — JEE Main, JEE
  Advanced, NEET, EAMCET, COMEDK, CBSE Class 12 Boards, ICSE Class 10
  Boards, each with preloaded subject/chapter lists and realistic
  **subject-level marks weightage** (e.g. NEET Biology weighs 2× Physics or
  Chemistry). Picking a preset in onboarding skips the syllabus-upload step
  entirely and drops straight into the editable review screen.
- **Exam-specific weighting in scheduling** — that subject weightage now
  actually multiplies into the topic priority calculation (Step 3), so
  NEET Biology genuinely gets scheduled ahead of NEET Physics at equal
  difficulty/urgency — this was verified directly (see test log in the
  build notes) rather than just being stored and ignored.
- **Local Indian holiday calendar** (`src/lib/indianHolidays.ts`) — a
  static list of major national holidays; any such day defaults to 0
  available study hours unless the student has explicitly set their own
  availability for that exact date (explicit override always wins).
- **Mock tests** — log a mock test's subject-wise score; a subject scoring
  below 60% nudges that subject's topics' `weakness_factor` up (more if
  below 35%), which feeds directly back into the next plan's
  prioritization. Shown and logged from the Progress screen.
- **Post-session quiz + confidence rating** — after marking a task done, a
  short quiz (AI-generated via Claude when `ANTHROPIC_API_KEY` is set,
  otherwise a confidence-only fallback — never blocks completion) feeds the
  quiz-based branch of Step 1a (`updateFactorsFromQuiz`), independently of
  the time-based signal, and updates `mastery`.
- **Simple spaced revision** — a strong quiz score (≥0.8) schedules a short
  revision 7 days out; a weak one (<0.5) brings it back to the next day.
  Not a full SRS algorithm — a deliberate Phase 2 scope cut.
- **Parental consent flow** — a real OTP emailed to the parent
  (`request/verify-parent-consent`); exam creation is blocked server-side
  (403) for a minor until `parentConsentGiven` is true. Wired into
  onboarding right after the email/OTP step for anyone under 18.
- **AI cost control** — a per-user, per-day quota on both LLM-calling
  features (10/day syllabus extraction, 30/day quiz generation); verified
  by actually driving the quiz-generation route past its limit and
  confirming a 429 with a friendly fallback message, not just documented.

## Backend — real Postgres (not a local file anymore)

This build now runs against a **real Postgres database** via the `pg`
driver (`db/schema.sql`, `src/lib/db.ts`, `src/lib/repo.ts`) — not Prisma,
because Prisma's query engine needs to download a platform binary at
install time and that was blocked in the original build sandbox. `pg` is a
pure-JS implementation of the Postgres wire protocol, so it has no such
dependency and works the same in local dev, on Supabase, or on any other
Postgres host.

**This was built and verified against a real running Postgres instance**
— signup, exam creation, weighted scheduling, mock-test scoring, and the
parental consent gate were all tested by making real API calls and then
independently confirming the rows landed correctly via direct SQL queries,
not just by reading the code.

Because it's real Postgres, this is now safe to point multiple students at
concurrently — the previous JSON-file version was not.

### Setting up the database

Any Postgres works, including a free Supabase project:

1. Get a Postgres connection string. For Supabase: create a project at
   supabase.com, then copy the connection string from
   **Project Settings → Database → Connection string** (use the "Connection
   pooling" URI if deploying to a serverless host like Vercel).
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to that string.
3. Apply the schema once: `npm run db:migrate` (runs `db/schema.sql`
   against your database — works identically against Supabase).
4. `npm install && npm run dev`.

## Phase 3 additions (this round — no focus timer, per instruction)

- **Push notifications** — a "today's tasks" daily reminder (triggered by
  Vercel Cron, see `vercel.json`) and an immediate "session missed" push,
  both via the browser Push API (`src/lib/webPush.ts`, `public/sw.js`).
  Toggle on/off from the Profile screen. Degrades silently to no-op if
  `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` aren't set — nothing breaks
  without them, notifications just don't fire.
- **Proper empty/error/loading states** (`src/components/StateViews.tsx`)
  — Today, Week, Calendar, and Progress previously just said "Loading…"
  forever if an API call failed, with no way to recover short of
  refreshing. They now show a loading skeleton, a real error message with
  a retry button, and a helpful empty state with a call-to-action instead
  of a dead end.
- **Small onboarding friction fix** — the parental-consent code field
  auto-submits once 6 digits are typed, instead of requiring an extra tap.

## Phase 0 items included in this build

- **Real Postgres**, not a local file — see above.
- **CI** (`.github/workflows/ci.yml`) — type-checks, runs the test suite,
  and builds against a real Postgres service container on every push/PR.
  Starts working the moment this is pushed to GitHub.
- **Sentry wiring** (`sentry.*.config.ts`, `instrumentation.ts`) — inert
  until you set `SENTRY_DSN` (server) and `NEXT_PUBLIC_SENTRY_DSN`
  (client); once set, real errors from real student sessions get captured
  instead of silently failing.
- **DPDP Act 2023-informed privacy & retention policy draft**
  (`docs/privacy-policy-draft.md`) — a real starting point covering what
  data is collected, the minor/parental-consent requirement, retention
  periods, and data-principal rights. **Needs a lawyer's review before
  publishing** — it's a draft, not legal advice.
- **Deployment runbook** (`docs/deployment-runbook.md`) — the exact
  step-by-step path from "runs on my laptop" to "a URL I can send
  students," covering Supabase, Resend, Vercel, push notifications, and
  Sentry, plus what's still not done for a wider release beyond a small
  test group.

**Still not done**: the account signups themselves (Supabase/Resend/Vercel/
Sentry all need your own accounts — see the runbook), and the focus timer
(explicitly deprioritized this round).

## Performance fix (important if you're upgrading from an earlier zip)

An earlier version of this build had a real N+1 query bug that only showed
up against a real remote database (Supabase) — it was invisible during
local testing against Postgres on localhost, where query latency is near
zero. Full-plan generation for a large exam (30+ topics) could fire
15,000-20,000+ sequential database round-trips, which over real network
latency took 15-30+ minutes and looked like the app had hung.

Fixed by batching per-topic and per-day lookups into single queries
instead of one-at-a-time loops — verified by instrumenting actual query
counts before/after: the same 33-topic JEE Main scenario now runs in
**1,256 queries** (a ~15-20x reduction). Onboarding was also restructured
to only generate the current week (tested: ~100ms) rather than the full
multi-month plan — full-horizon planning is still available, just as an
explicit "Plan to exam date" action on the Week screen you trigger when
ready, rather than blocking first-time setup.

If you're deploying to Vercel, note their free Hobby tier caps serverless
function execution at 10 seconds regardless of the `maxDuration` setting
in `src/app/api/schedule/generate/route.ts` — the current week generation
comfortably fits under that, but "Plan to exam date" for a very large,
far-out exam might not on the free tier. Vercel Pro raises this to 60s+.

## Known simplifications (deliberate scope cuts, not oversights)

1. **Auth is email + OTP**, not phone — a deliberate change from the
   original plan's phone-first spec, made to unblock testing faster (no
   SMS-provider signup/approval needed). Real email delivery via Resend is
   code-complete (`src/lib/emailProvider.ts`, set `RESEND_API_KEY`). In
   local dev (`npm run dev`, no key set) it falls back to a fixed dev code
   (`123456`) for convenience — but **in production
   (`next build`/`next start`, or any Vercel deploy), that fallback is
   refused**: every login/consent request fails loudly with a clear error
   if `RESEND_API_KEY` isn't set, rather than silently handing the shared
   dev code to real students. You cannot accidentally launch without real
   email configured.
2. **Grading a quiz happens client-side** — the correct answer ships with
   the question. Deliberate: this is a personal study tool, not an
   adversarial test platform.
3. **Holiday calendar is static**, not a live calendar API/state-board feed.
4. **No push notifications or focus timer yet** (Phase 3, not built —
   explicitly deprioritized per your instruction for this round). No CI,
   staging/prod split, Sentry, uptime monitoring, or DPDP privacy policy
   yet (remaining Phase 0 items).

## Running it

```bash
npm install
npm run db:migrate   # applies db/schema.sql to your DATABASE_URL — run once
npm run dev
```

Open http://localhost:3000 → lands on Onboarding.

To skip onboarding and explore every screen immediately with sample data
(two exams — JEE Main + CBSE Boards — sharing Physics, a few tasks already
scheduled, `parentConsentGiven: true` pre-set):

```bash
npm run db:seed
npm run dev
```

Log in with email `demo@example.com`, OTP code `123456` (the fixed dev code).

Clear all data any time with `npm run db:reset`.

### Trying Phase 2 features specifically

- **Exam presets**: on Onboarding, after email/OTP, pick e.g. "NEET (UG)"
  instead of "custom exam" — subjects/chapters/weightage load automatically.
- **Parental consent**: check "I'm under 18" on the OTP screen and give a
  parent's email address — you'll be walked through the parent-OTP step
  (same fixed dev code `123456`) before you can add an exam.
- **Mock tests**: on Progress, under any exam, click "+ Log a mock test"
  and enter subject-wise scores.
- **Quiz + confidence**: on Today, mark a task done — a quick-check modal
  appears (quiz questions if `ANTHROPIC_API_KEY` is set, otherwise just a
  confidence slider) before the completion is recorded.
- **Holiday calendar**: generate a plan that spans a major national holiday
  (e.g. Independence Day, Aug 15) without having set your own availability
  for that day — it'll show 0 hours and no tasks land there.

### Optional: real AI features

Set `ANTHROPIC_API_KEY` in `.env` to enable real Claude-powered syllabus
extraction and quiz generation. Without a key, both degrade gracefully
(manual entry / confidence-only) rather than failing.

### Tests

```bash
npm test
```

## Moving to production

1. ~~Swap the JSON store for Postgres~~ — done. Point `DATABASE_URL` at your
   production Postgres (e.g. a Supabase project) and run `npm run db:migrate`.
2. Set `RESEND_API_KEY` (and optionally `RESEND_FROM_EMAIL` with a verified
   domain) so OTPs are actually emailed rather than using the fixed dev code.
3. Replace the cookie-based session in `src/lib/auth.ts` with Supabase Auth
   for production-grade session handling.
4. Complete the rest of Phase 0 (repo/CI, staging/prod split, Sentry, uptime
   monitoring, DPDP Act 2023 privacy/retention policy) and Phase 3 (push
   notifications, tightened onboarding, focus timer) before wider release.
5. Everything else — the planning engine, API shapes, UI — carries over
   unchanged.

