import { Pool } from "pg";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set — copy .env.example to .env first.");
    process.exit(1);
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  await pool.query(`truncate users cascade`);
  await pool.query(`truncate subjects cascade`);
  await pool.query(`truncate otps`);
  await pool.query(`truncate ai_usage`);
  console.log("Cleared all data from the database.");
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
