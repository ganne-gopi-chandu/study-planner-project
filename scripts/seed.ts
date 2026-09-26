/**
 * Seeds a demo account against the real Postgres DB so you can explore
 * Today/Week/Progress without clicking through onboarding first.
 *   npm run db:migrate   (once, to create tables)
 *   npm run db:seed
 * Demo login: email "demo@example.com", OTP code "123456" (fixed dev code).
 */
import { Pool } from "pg";

function id(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}
function today(offset: number) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set — copy .env.example to .env first.");
    process.exit(1);
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  const userId = id("user");
  const examId = id("exam");
  const boardsExamId = id("exam");
  const subjPhysics = id("subj");
  const subjChem = id("subj");
  const topicKinematics = id("topic");
  const topicOrganic = id("topic");
  const topicElectro = id("topic");

  await pool.query(
    `insert into users (id, email, name, is_minor, parent_email, parent_consent_given)
     values ($1,'demo@example.com','Demo Student',true,'parent@example.com',true)
     on conflict (email) do nothing`,
    [userId]
  );
  const existing = await pool.query(`select id from users where email='demo@example.com'`);
  const realUserId = existing.rows[0].id;

  await pool.query(
    `insert into exams (id, user_id, name, date, priority, target_score, exam_type) values
     ($1,$2,'JEE Main 2027','2027-01-15',1,'250/300','JEE_MAIN'),
     ($3,$2,'Class 12 Boards','2026-12-10',1,'95%','CBSE_BOARDS_12')
     on conflict do nothing`,
    [examId, realUserId, boardsExamId]
  );

  await pool.query(
    `insert into subjects (id, name) values ($1,'Physics'),($2,'Chemistry')
     on conflict (name) do nothing`,
    [subjPhysics, subjChem]
  );
  const physicsRow = await pool.query(`select id from subjects where name='Physics'`);
  const chemRow = await pool.query(`select id from subjects where name='Chemistry'`);
  const physicsId = physicsRow.rows[0].id;
  const chemId = chemRow.rows[0].id;

  await pool.query(
    `insert into exam_subjects (id, exam_id, subject_id, weightage) values
     ($1,$2,$3,1.2), ($4,$2,$5,1.0), ($6,$7,$3,0.8)
     on conflict do nothing`,
    [id("exsub"), examId, physicsId, id("exsub"), chemId, id("exsub"), boardsExamId]
  );

  await pool.query(
    `insert into topics (id, subject_id, chapter, baseline_estimated_hours, difficulty_factor, weakness_factor, mastery, importance_weight)
     values
     ($1,$2,'Kinematics',8,1.2,1.1,0.3,1.1),
     ($3,$2,'Electrostatics',6,1.0,1.0,0.1,1.0),
     ($4,$5,'Organic Chemistry Basics',7,0.9,1.0,0.4,1.0)
     on conflict (subject_id, chapter) do nothing`,
    [topicKinematics, physicsId, topicElectro, topicOrganic, chemId]
  );

  const availValues: string[] = [];
  const availParams: any[] = [];
  let p = 1;
  for (let i = 0; i < 14; i++) {
    availValues.push(`($${p++},$${p++},$${p++},6,7.5,1,3.5)`);
    availParams.push(id("avail"), realUserId, today(i));
  }
  await pool.query(
    `insert into availability (id, user_id, day, college_hours, sleep_hours, commute_hours, free_hours)
     values ${availValues.join(",")}
     on conflict (user_id, day) do nothing`,
    availParams
  );

  const kinRow = await pool.query(`select id from topics where chapter='Kinematics'`);
  const orgRow = await pool.query(`select id from topics where chapter='Organic Chemistry Basics'`);
  const eleRow = await pool.query(`select id from topics where chapter='Electrostatics'`);

  await pool.query(
    `insert into study_tasks (id, topic_id, exam_id, task_type, planned_duration, scheduled_day, status)
     values
     ($1,$2,$3,'LEARNING',1.5,$4,'PENDING'),
     ($5,$6,$3,'PRACTICE',1,$4,'PENDING'),
     ($7,$8,$3,'REVISION',0.75,$9,'PENDING')`,
    [id("task"), kinRow.rows[0].id, examId, today(0), id("task"), orgRow.rows[0].id, id("task"), eleRow.rows[0].id, today(1)]
  );

  console.log("Seeded demo data.");
  console.log("Log in with email demo@example.com, OTP code 123456");
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
