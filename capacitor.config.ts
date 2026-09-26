import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Capacitor wraps this Next.js app (server-rendered, with API routes) in a
 * native iOS/Android shell by loading the DEPLOYED web app inside a native
 * WebView — this is the standard approach for a Next.js app with a real
 * backend (as opposed to a purely static site, which could bundle its
 * assets directly into the native app instead).
 *
 * This means: deploy to Vercel FIRST (see docs/deployment-runbook.md),
 * then replace the placeholder URL below with your real deployed URL
 * before building the native app. Local native testing can point at your
 * local dev server's LAN IP instead (see docs/native-app-build.md).
 */
const config: CapacitorConfig = {
  appId: "com.yourcompany.planner", // change to your own reverse-DNS app id before publishing
  appName: "Planner",
  webDir: "public", // unused by the remote-URL pattern below, but required by the CLI
  server: {
    // REPLACE with your real deployed URL before building for real devices
    // or app store submission.
    url: "https://your-app.vercel.app",
    cleartext: false,
  },
  ios: {
    contentInset: "automatic",
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
