import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#0F0B24",
        panel: "#171233",
        ink: "#F5F3FF",
        inkmuted: "#9E93C5",
        line: "rgba(255, 255, 255, 0.12)",
        // Primary brand accent — vibrant violet
        brand: "#8B5CF6",
        brandsoft: "rgba(139, 92, 246, 0.20)",
        // Secondary accent — warm neon coral
        coral: "#FF7A45",
        coralsoft: "rgba(255, 122, 69, 0.20)",
        gold: "#F59E0B",
        goldsoft: "rgba(245, 158, 11, 0.20)",
        teal: "#14B8A6",
        tealsoft: "rgba(20, 184, 166, 0.20)",
        // Feasibility status indicators
        feasgreen: "#10B981",
        feasyellow: "#F59E0B",
        feasred: "#EF4444",
        // Subject color-coding palette
        subj1: "#A855F7",
        subj1soft: "rgba(168, 85, 247, 0.22)",
        subj2: "#14B8A6",
        subj2soft: "rgba(20, 184, 166, 0.22)",
        subj3: "#F59E0B",
        subj3soft: "rgba(245, 158, 11, 0.22)",
        subj4: "#F43F5E",
        subj4soft: "rgba(244, 63, 94, 0.22)",
        subj5: "#3B82F6",
        subj5soft: "rgba(59, 130, 246, 0.22)",
        subj6: "#22C55E",
        subj6soft: "rgba(34, 197, 94, 0.22)",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        card: "16px",
      },
      boxShadow: {
        card: "0 8px 32px 0 rgba(0, 0, 0, 0.4), 0 0 20px 0 rgba(139, 92, 246, 0.1)",
        glow: "0 0 25px rgba(139, 92, 246, 0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
