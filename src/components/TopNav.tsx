"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, ListTodo, TrendingUp, User, CalendarRange, LogOut, Sparkles, Flame } from "lucide-react";
import { api } from "@/lib/apiClient";

const TABS = [
  { href: "/today", label: "Today", icon: ListTodo, color: "from-purple-600 to-pink-600 shadow-purple-500/25" },
  { href: "/week", label: "Week", icon: CalendarRange, color: "from-cyan-500 to-blue-600 shadow-cyan-500/25" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, color: "from-amber-500 to-rose-500 shadow-amber-500/25" },
  { href: "/progress", label: "Progress", icon: TrendingUp, color: "from-emerald-500 to-teal-600 shadow-emerald-500/25" },
  { href: "/profile", label: "Profile", icon: User, color: "from-indigo-500 to-purple-600 shadow-indigo-500/25" },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [streak, setStreak] = useState<number>(0);

  useEffect(() => {
    api.me().then((res) => {
      if (res?.stats) {
        setStreak(res.stats.streakDays ?? 0);
      }
    }).catch(() => {});
  }, []);

  async function signOut() {
    await api.logout();
    router.push("/onboarding");
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0F0B24]/85 backdrop-blur-xl transition-all">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <div className="flex items-center gap-3">
            <Link href="/today" className="group flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 via-fuchsia-500 to-coral text-white shadow-lg shadow-violet-500/30 transition group-hover:scale-105">
                <Sparkles size={18} className="animate-pulse text-white" />
              </div>
              <span className="font-display text-xl font-bold tracking-tight text-white group-hover:text-purple-300 transition-colors">
                Study<span className="italic font-normal text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-coral ml-0.5">Planner</span>
              </span>
            </Link>

            <div className="flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 px-3 py-1 text-xs font-extrabold text-amber-300 shadow-md backdrop-blur-md">
              <Flame size={14} className="fill-amber-400 text-amber-400 animate-pulse" />
              <span>{streak} Day{streak === 1 ? "" : "s"} Streak</span>
            </div>
          </div>

          {/* Desktop/tablet nav */}
          <nav className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-[#171233]/90 p-1.5 shadow-lg backdrop-blur-md md:flex">
            {TABS.map((t) => {
              const active = pathname === t.href;
              const Icon = t.icon;
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? `bg-gradient-to-r ${t.color} text-white shadow-md scale-[1.03]`
                      : "text-purple-200/70 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={16} strokeWidth={active ? 2.3 : 1.8} />
                  {t.label}
                </Link>
              );
            })}
          </nav>

          <button
            onClick={signOut}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-purple-200/70 hover:bg-rose-500/20 hover:text-rose-300 border border-transparent hover:border-rose-500/30 transition-all"
            title="Sign Out"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0F0B24]/95 backdrop-blur-xl md:hidden shadow-2xl">
        <div className="mx-auto flex max-w-5xl items-stretch justify-around px-1 py-1.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={`flex flex-1 flex-col items-center gap-1 py-1 text-[11px] font-medium transition-all ${
                  active ? "text-white font-bold scale-105" : "text-purple-200/60 hover:text-white"
                }`}
              >
                <div
                  className={`flex items-center justify-center rounded-full px-3 py-1 transition-all ${
                    active ? `bg-gradient-to-r ${t.color} text-white shadow-md` : ""
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.5 : 1.8} />
                </div>
                {t.label}
              </Link>
            );
          })}
        </div>
        <div style={{ height: "env(safe-area-inset-bottom, 0px)" }} />
      </nav>
    </>
  );
}

