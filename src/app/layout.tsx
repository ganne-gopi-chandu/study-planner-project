import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Planner — exam-first study planning",
  description: "Auto-adjusting daily study plans built from your exams, not the other way around.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Planner",
  },
};

export const viewport: Viewport = {
  // viewport-fit=cover lets content extend under the notch/home-indicator
  // area on iOS, which we then pad for explicitly with env(safe-area-*) —
  // needed for the fixed bottom tab bar to sit correctly in the native
  // wrapper rather than under the home-indicator gesture area.
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#6D28D9",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen overscroll-none bg-paper font-body text-ink">{children}</body>
    </html>
  );
}
