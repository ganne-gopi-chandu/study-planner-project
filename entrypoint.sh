#!/bin/sh
set -e

echo "=== Study Planner Container Entrypoint ==="

if [ -n "$DATABASE_URL" ]; then
  echo "Applying database schema migrations..."
  psql "$DATABASE_URL" -f /app/db/schema.sql || echo "Schema migration note: tables may already exist."

  echo "Seeding initial exam presets & demo data..."
  npx tsx /app/scripts/seed.ts || echo "Seeding completed/skipped."
fi

echo "Starting Next.js Server on port 3000..."
exec npm start
