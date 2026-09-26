# Building the native app (iOS / Android)

This app is wrapped as a native app using **Capacitor**, which loads your
deployed web app inside a native shell — you get a real installable app
(App Store / Play Store ready, native icon, splash screen, status bar
styling) while reusing 100% of the existing Next.js frontend and backend,
rather than rewriting every screen in a different framework.

**Why this approach, not React Native:** this app has real server-side
API routes (database access, AI calls, auth) — not just static pages. A
Capacitor wrapper loads your actual deployed site, so all of that keeps
working exactly as-is. A React Native rewrite would mean redoing all 7+
screens from scratch in different UI primitives for no functional gain.

## What you need (not included here)

- **For iOS**: a Mac with Xcode installed, and an active Apple Developer
  account ($99/year) to actually publish to the App Store (you can build
  and run on your own device / the simulator for free).
- **For Android**: Android Studio installed. A Google Play Developer
  account ($25 one-time) to publish.
- Your app **already deployed** to a real URL (Vercel) — see
  `docs/deployment-runbook.md`. The native app loads that URL; it doesn't
  bundle the app's code directly.

## One-time setup

1. Deploy to Vercel first (see the deployment runbook) and get your real
   URL, e.g. `https://your-app.vercel.app`.

2. Update `capacitor.config.ts` — replace the placeholder URL:
   ```ts
   server: {
     url: "https://your-app.vercel.app",  // your real deployed URL
     cleartext: false,
   },
   ```
   Also change `appId` from `com.yourcompany.planner` to your own
   reverse-DNS identifier (e.g. `com.yourname.planner`) — this is
   permanent once published, so pick it deliberately.

3. Install dependencies and add the native platforms:
   ```bash
   npm install
   npm run cap:add:ios       # only if building for iOS (needs a Mac)
   npm run cap:add:android   # only if building for Android
   npm run cap:sync
   ```
   This creates `ios/` and `android/` folders — real native Xcode/Android
   Studio projects, committed to your repo like any other native app.

## Generating app icons and splash screen

The source icon is at `assets/icon-source.svg` (1024×1024, the app's
signature "load gauge" bars motif — not a generic mark). Generate every
required platform size automatically:

```bash
npm install --save-dev @capacitor/assets
# Capacitor Assets needs a PNG source, not SVG — convert once:
# (use any image tool, or an online SVG-to-PNG converter, to export
#  assets/icon-source.svg at 1024x1024 as assets/icon.png)
npx capacitor-assets generate
```

This fills in all required icon sizes for both platforms, plus a basic
splash screen, into the `ios/` and `android/` folders.

## Building and running

**iOS (needs a Mac + Xcode):**
```bash
npm run cap:open:ios
```
Opens the project in Xcode. Pick a simulator or your connected iPhone,
hit Run. For App Store submission, use Xcode's Archive → Distribute flow
once you're ready (needs your Apple Developer account set up in Xcode).

**Android (needs Android Studio):**
```bash
npm run cap:open:android
```
Opens the project in Android Studio. Run on an emulator or connected
device. For Play Store submission, use Build → Generate Signed Bundle.

## Updating the app after you change the web app

Since the native app loads your deployed URL, **most changes need no
native rebuild at all** — redeploy to Vercel and the native app picks it
up automatically next time it loads. You only need to repeat the
`cap:sync` + native rebuild steps when you:
- Change `capacitor.config.ts` itself
- Add a new native plugin (e.g. real push notifications, camera access)
- Change the app icon/splash screen
- Need a new build to resubmit to the App Store / Play Store (both stores
  periodically require you to rebuild against a newer SDK version even
  with no code changes — check their current requirements before your
  next submission)

## Native push notifications (not included — a follow-up, not this build)

The web-push notifications already built (`src/lib/webPush.ts`) work
inside the Capacitor WebView on Android reasonably well, but **iOS Safari
WebViews don't support the Web Push API** — for real iOS push
notifications you'd need `@capacitor/push-notifications` wired to Firebase
Cloud Messaging (Android) and Apple Push Notification service (iOS,
requires an Apple Developer account + push certificate). This is real,
separate work — flagging it clearly rather than pretending the current
web-push implementation covers native push on iOS.

## Testing against your local dev server (before deploying)

To test the native shell against your local machine instead of a deployed
URL (useful while iterating): find your computer's LAN IP (e.g.
`192.168.1.42`), run `npm run dev`, and temporarily set
`capacitor.config.ts`'s `server.url` to `http://192.168.1.42:3000` — your
phone/simulator needs to be on the same network. Switch back to your real
deployed URL before building for distribution.
