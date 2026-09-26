// Sentry error tracking (Phase 0). Only activates when SENTRY_DSN is set —
// safe to leave unset for local dev, nothing breaks either way.
import * as Sentry from "@sentry/nextjs";

if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 0.2,
    // Session replay is genuinely useful for a small student-testing cohort
    // (seeing what a confused tap sequence looked like) but keep the sample
    // rate low to control cost.
    replaysSessionSampleRate: 0.05,
    replaysOnErrorSampleRate: 1.0,
  });
}
