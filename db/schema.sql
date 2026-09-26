-- Study Planner — Postgres schema
-- Works against any Postgres, including Supabase (just point DATABASE_URL
-- at your Supabase connection string — nothing else changes).
--
-- Apply with: psql "$DATABASE_URL" -f db/schema.sql
-- or, on Supabase: paste into the SQL Editor and run once.

create table if not exists users (
  id                    text primary key,
  email                 text unique not null,
  name                  text,
  is_minor              boolean not null default false,
  parent_email          text,
  parent_consent_given  boolean not null default false,
  created_at            timestamptz not null default now()
);

create table if not exists exams (
  id            text primary key,
  user_id       text not null references users(id) on delete cascade,
  name          text not null,
  date          date not null,
  priority      int not null default 1,
  target_score  text,
  exam_type     text, -- preset key (e.g. 'NEET') or null for a custom exam
  created_at    timestamptz not null default now()
);
create index if not exists idx_exams_user on exams(user_id);

create table if not exists subjects (
  id          text primary key,
  name        text unique not null,
  created_at  timestamptz not null default now()
);

create table if not exists exam_subjects (
  id          text primary key,
  exam_id     text not null references exams(id) on delete cascade,
  subject_id  text not null references subjects(id) on delete cascade,
  weightage   numeric not null default 1.0,
  unique (exam_id, subject_id)
);
create index if not exists idx_exam_subjects_exam on exam_subjects(exam_id);

create table if not exists topics (
  id                        text primary key,
  subject_id                text not null references subjects(id) on delete cascade,
  chapter                   text not null,
  baseline_estimated_hours  numeric not null default 2.0,
  difficulty_factor         numeric not null default 1.0,
  weakness_factor           numeric not null default 1.0,
  mastery                   numeric not null default 0.0,
  importance_weight         numeric not null default 1.0,
  created_at                timestamptz not null default now(),
  unique (subject_id, chapter)
);
create index if not exists idx_topics_subject on topics(subject_id);

-- Per-exam depth override (Phase 1/2 gap fix): the same shared Topic can
-- need different depth for different exams (e.g. JEE Physics vs board
-- Physics). If a row exists here for (exam_id, topic_id), it overrides the
-- topic's default baseline_estimated_hours for that exam's scheduling.
create table if not exists exam_topic_overrides (
  id                        text primary key,
  exam_id                   text not null references exams(id) on delete cascade,
  topic_id                  text not null references topics(id) on delete cascade,
  baseline_estimated_hours  numeric not null,
  unique (exam_id, topic_id)
);

create table if not exists study_tasks (
  id                  text primary key,
  topic_id            text not null references topics(id) on delete cascade,
  exam_id             text references exams(id) on delete set null,
  task_type           text not null check (task_type in ('LEARNING','PRACTICE','REVISION','BUFFER')),
  planned_duration    numeric not null,
  scheduled_day       date not null,
  scheduled_start     text,
  deadline            date,
  status              text not null default 'PENDING' check (status in ('PENDING','IN_PROGRESS','DONE','MISSED')),
  is_manually_edited  boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists idx_tasks_topic on study_tasks(topic_id);
create index if not exists idx_tasks_exam on study_tasks(exam_id);
create index if not exists idx_tasks_day on study_tasks(scheduled_day);

-- A task can count toward more than one exam (Step 3a — shared subject).
create table if not exists study_task_exams (
  id             text primary key,
  study_task_id  text not null references study_tasks(id) on delete cascade,
  exam_id        text not null references exams(id) on delete cascade,
  unique (study_task_id, exam_id)
);

create table if not exists study_sessions (
  id                text primary key,
  task_id           text not null references study_tasks(id) on delete cascade,
  start_time        timestamptz,
  end_time          timestamptz,
  planned_duration  numeric not null,
  actual_duration   numeric,
  focus_score       numeric,
  created_at        timestamptz not null default now()
);
create index if not exists idx_sessions_task on study_sessions(task_id);

create table if not exists reviews (
  id           text primary key,
  topic_id     text not null references topics(id) on delete cascade,
  review_date  timestamptz not null default now(),
  quiz_score   numeric,
  confidence   numeric
);
create index if not exists idx_reviews_topic on reviews(topic_id);

create table if not exists availability (
  id             text primary key,
  user_id        text not null references users(id) on delete cascade,
  day            date not null,
  college_hours  numeric not null default 0,
  sleep_hours    numeric not null default 8,
  commute_hours  numeric not null default 0,
  free_hours     numeric not null,
  unique (user_id, day)
);
create index if not exists idx_availability_user on availability(user_id);

create table if not exists mock_tests (
  id          text primary key,
  user_id     text not null references users(id) on delete cascade,
  exam_id     text not null references exams(id) on delete cascade,
  name        text not null,
  date        date not null,
  created_at  timestamptz not null default now()
);

create table if not exists mock_test_scores (
  id            text primary key,
  mock_test_id  text not null references mock_tests(id) on delete cascade,
  subject_id    text not null references subjects(id) on delete cascade,
  obtained      numeric not null,
  max           numeric not null
);

create table if not exists otps (
  email       text not null,
  purpose     text not null check (purpose in ('login','parent_consent')),
  code        text not null,
  expires_at  timestamptz not null,
  primary key (email, purpose)
);

create table if not exists ai_usage (
  user_id  text not null,
  feature  text not null,
  day      date not null,
  count    int not null default 0,
  primary key (user_id, feature, day)
);

-- Phase 3 — web push subscriptions (browser Notification/Push API).
create table if not exists push_subscriptions (
  id          text primary key,
  user_id     text not null references users(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  created_at  timestamptz not null default now()
);
create index if not exists idx_push_user on push_subscriptions(user_id);
