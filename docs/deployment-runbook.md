# Deployment Runbook — getting this in front of real students

This is the checklist to go from "runs on my laptop" to "a URL I can send
to 10-20 students." Each numbered step needs an account only you can
create (I can't sign up for these on your behalf) — but the app code is
already written to just need the resulting keys dropped into environment
variables.

## 1. Database — Supabase (free tier is enough for a small test cohort)

1. Create an account at [supabase.com](https://supabase.com), create a new
   project.
2. Go to **Project Settings → Database**, copy the connection string
   (use the "Connection pooling" one if you're deploying to Vercel).
3. Save it — you'll paste it into Vercel's environment variables as
   `DATABASE_URL` in step 3.
4. Once deployed (or from your local machine pointed at this connection
   string), run: `npm run db:migrate` — this applies `db/schema.sql`, and
   only needs to run once.

## 2. Email — Resend (so login codes are actually emailed to students)

1. Create a free account at [resend.com](https://resend.com) — no card
   required. Free tier covers a small test group comfortably (check
   resend.com/pricing for current limits).
2. Get your **API key** from the dashboard.
3. For quick testing, you can send from Resend's shared `onboarding@resend.dev`
   address with no extra setup. For anything more real, verify your own
   domain in Resend's dashboard and send from your own address instead.
4. Add to your environment variables: `RESEND_API_KEY=...` and, if you
   verified a domain, `RESEND_FROM_EMAIL=you@yourdomain.com`.
5. Without `RESEND_API_KEY` set, the app silently falls back to a fixed
   dev code (`123456`) — fine for you testing alone, **not fine** for
   students who need a real emailed code.

## 3. Hosting — Vercel (natural fit for Next.js)

1. Push this repo to a GitHub repository.
2. Create an account at [vercel.com](https://vercel.com), import the repo.
3. In the project's **Settings → Environment Variables**, add:
   - `DATABASE_URL` (from step 1)
   - `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (from step 2)
   - `ANTHROPIC_API_KEY` (optional — for real AI syllabus extraction/quizzes)
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CONTACT_EMAIL`
     (optional — for push notifications, see step 4)
   - `CRON_SECRET` (optional but recommended if using step 4's cron)
   - `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` (optional — see step 5)
4. Deploy. Vercel gives you a URL like `your-app.vercel.app` — that's what
   you send to students.
5. **Staging vs production, for free**: every git branch/PR Vercel deploys
   automatically gets its own preview URL. Keep `main` as production
   (what students use) and test changes on a branch first — this is your
   dev → staging → prod split without any extra setup.

## 4. Push notifications (optional but recommended for a real test)

1. Generate a key pair locally: `npx web-push generate-vapid-keys`
2. Add the public/private key to Vercel's env vars as `VAPID_PUBLIC_KEY`
   and `VAPID_PRIVATE_KEY`, plus `VAPID_CONTACT_EMAIL=mailto:you@x.com`.
3. `vercel.json` already schedules a daily reminder push via Vercel Cron —
   no extra setup needed once the keys are set, beyond adding a
   `CRON_SECRET` env var (any random string) so the endpoint can't be
   triggered by anyone who finds the URL.

## 5. Error tracking — Sentry (optional but genuinely useful for a test)

1. Create an account at [sentry.io](https://sentry.io), create a Next.js
   project.
2. Copy the DSN, add it as both `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN`
   in Vercel's env vars (the client and server need it separately).
3. Redeploy — errors from real students' sessions will now show up in
   Sentry's dashboard instead of silently failing.

## 6. Privacy policy (do this before any real student signs up)

1. Fill in the placeholders in `docs/privacy-policy-draft.md` — it's
   written to be DPDP Act-informed, but **get it reviewed by a lawyer**
   before publishing, especially the minor-consent section.
2. Link it from the app (e.g. in onboarding, near the parental consent
   step) once finalized.

## 7. Before you actually message students

- [ ] Test the whole flow yourself on the deployed URL, on your phone,
      on mobile data (not wifi) — this catches things local testing won't.
- [ ] Confirm a real OTP email actually arrives (test with your own
      address) — check spam/promotions folders too, since that's a real
      risk with email delivery for a fresh sender address.
- [ ] Confirm the privacy policy is linked and accurate.
- [ ] Decide what you'll actually ask students to do and track (the plan's
      Phase 4 — usage rate, missed sessions, whether they trust the
      auto-rescheduling, whether they come back the next day) — this
      needs a plan on your end, not something the app tracks automatically
      yet.

## What's still not done for a wider release (beyond a small test)

- CI (`.github/workflows/ci.yml`) is written and runs automatically on
  push once this is on GitHub — but nobody's watching it fail yet; set up
  branch protection requiring it to pass before merging to `main` once
  more than one person is contributing.
- No automated backups configured — Supabase's free tier has limited
  backup retention; check their current policy before trusting it for
  data you can't afford to lose.
- No rate limiting on API routes beyond the AI-feature quotas already
  built in — fine for a small trusted test group, worth revisiting before
  a public launch.
