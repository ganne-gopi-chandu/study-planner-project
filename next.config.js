const { withSentryConfig } = require("@sentry/nextjs");

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    instrumentationHook: true,
  },
};

// withSentryConfig is safe to apply unconditionally — it only uploads
// source maps / wraps build output if SENTRY_AUTH_TOKEN + org/project are
// set at build time; otherwise it's a no-op passthrough.
module.exports = process.env.SENTRY_DSN
  ? withSentryConfig(nextConfig, {
      silent: true,
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
    })
  : nextConfig;
