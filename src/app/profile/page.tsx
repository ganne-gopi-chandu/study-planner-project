"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TopNav } from "@/components/TopNav";
import { NotificationToggle } from "@/components/NotificationToggle";
import { EditExamModal } from "@/components/EditExamModal";
import { api } from "@/lib/apiClient";
import { User, Mail, Shield, Plus, Trash2, Save, CheckCircle2, Sparkles, Pencil, Calendar, Target, BookOpen } from "lucide-react";

function daysUntil(dateIso: string) {
  const diff = Math.ceil((new Date(dateIso).getTime() - Date.now()) / 86400000);
  return diff;
}

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [exams, setExams] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    const me = await api.me();
    if (!me.user) {
      router.replace("/onboarding");
      return;
    }
    setUser(me.user);
    setName(me.user.name ?? "");
    const { exams } = await api.listExams();
    setExams(exams);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function saveName() {
    setSaving(true);
    setSaved(false);
    try {
      await api.updateMe({ name });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const [editingExam, setEditingExam] = useState<any | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function performDelete(id: string) {
    setDeleteError(null);
    setDeletingId(id);
    setConfirmDeleteId(null);

    const prevExams = exams;
    setExams((current) => current.filter((e) => e.id !== id));

    try {
      await api.deleteExam(id);
    } catch (err: any) {
      setExams(prevExams);
      setDeleteError(err.message || "Couldn't remove this exam — try again.");
    } finally {
      setDeletingId(null);
    }
  }

  if (loading || !user) {
    return (
      <div className="min-h-screen">
        <TopNav />
        <div className="mx-auto max-w-2xl px-5 py-20 text-center text-xs font-semibold text-inkmuted">Loading profile parameters...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <TopNav />
      <main className="mx-auto max-w-2xl px-5 py-8 pb-28 md:pb-10 space-y-6 animate-fade-in">
        {/* User Hero Header */}
        <div className="flex items-center gap-4 rounded-3xl border border-purple-500/30 bg-gradient-to-r from-purple-950/80 via-indigo-950/80 to-pink-950/80 p-6 shadow-2xl shadow-purple-500/10 backdrop-blur-xl">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-500 via-fuchsia-500 to-coral text-white font-bold text-2xl shadow-lg shadow-purple-500/30">
            {name ? name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">{name || "Study Planner User"}</h1>
            <p className="text-xs font-medium text-purple-200/80 flex items-center gap-1.5 mt-0.5">
              <Mail size={13} className="text-pink-400" /> {user.email}
            </p>
          </div>
        </div>

        {/* Profile Details Form */}
        <section className="glass-card rounded-3xl p-6 shadow-md border border-line/80 space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-inkmuted flex items-center gap-1.5">
            <User size={14} className="text-brand" /> Personal Information
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-inkmuted">Full Name</label>
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="flex-1 rounded-2xl border border-line bg-paper/80 px-4 py-2.5 text-sm outline-none focus:border-brand transition-all text-ink"
              />
              <button
                onClick={saveName}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-brand px-5 py-2.5 text-xs font-semibold text-white shadow-md hover:bg-brand/90 transition-all disabled:opacity-50"
              >
                {saved ? <CheckCircle2 size={14} /> : <Save size={14} />}
                <span>{saving ? "Saving..." : saved ? "Saved!" : "Save"}</span>
              </button>
            </div>
          </div>

          {user.isMinor && (
            <div className="rounded-2xl border border-brand/20 bg-brandsoft/30 p-3.5 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-brand flex items-center gap-1">
                <Shield size={12} /> Minor Account (Parental Guardian Consent Verified)
              </span>
              <p className="text-xs font-medium text-ink font-mono">{user.parentEmail || "Guardian Email Configured"}</p>
            </div>
          )}
        </section>

        {/* Notifications Card */}
        <section className="glass-card rounded-3xl p-6 shadow-md border border-line/80">
          <NotificationToggle />
        </section>

        {/* Active Exams Card */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-inkmuted flex items-center gap-1.5">
              <Sparkles size={14} className="text-brand" /> Registered Exams & Syllabus Options ({exams.length})
            </p>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-1 rounded-xl bg-purple-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-md shadow-purple-600/30 hover:bg-purple-500 transition-all"
            >
              <Plus size={14} />
              <span>Add Exam</span>
            </Link>
          </div>

          {deleteError && (
            <div className="rounded-2xl border border-feasred/20 bg-red-50/50 p-3 text-xs font-semibold text-feasred animate-slide-up">
              {deleteError}
            </div>
          )}

          <div className="flex flex-col gap-3">
            {exams.length === 0 && (
              <div className="rounded-3xl border border-dashed border-line/80 bg-panel p-8 text-center text-xs font-medium text-inkmuted">
                No target exams registered yet. Click "+ Add Exam" to set up your schedule.
              </div>
            )}
            {exams.map((exam) => {
              const left = daysUntil(exam.date);
              return (
                <div
                  key={exam.id}
                  className="glass-card flex flex-col gap-3 rounded-3xl p-5 shadow-sm border border-line/80 hover:border-brand/40 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-white text-base">{exam.name}</p>
                        {exam.priority > 1 && (
                          <span className="text-[10px] font-bold text-amber-300 bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 rounded-full">
                            High Priority Target
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-purple-200/70 font-medium flex items-center gap-2 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar size={12} className="text-purple-400" />
                          {new Date(exam.date).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        <span>·</span>
                        <span className="font-bold text-purple-300">
                          {left >= 0 ? `${left} days left` : "Past Exam"}
                        </span>
                        {exam.targetScore && (
                          <>
                            <span>·</span>
                            <span className="flex items-center gap-1 text-amber-300 font-semibold">
                              <Target size={12} /> Target: {exam.targetScore}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingExam(exam)}
                        className="inline-flex items-center gap-1 rounded-xl bg-purple-500/20 border border-purple-500/30 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-600 hover:text-white transition-all shadow-sm"
                      >
                        <Pencil size={13} /> Edit
                      </button>

                      {confirmDeleteId === exam.id ? (
                        <div className="flex items-center gap-2 animate-fade-in">
                          <button
                            type="button"
                            onClick={() => performDelete(exam.id)}
                            disabled={deletingId === exam.id}
                            className="rounded-xl bg-feasred px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700 transition-all disabled:opacity-50"
                          >
                            {deletingId === exam.id ? "Deleting..." : "Confirm Delete"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={deletingId === exam.id}
                            className="rounded-xl bg-panel border border-line px-3 py-1.5 text-xs font-semibold text-inkmuted hover:bg-paper transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(exam.id)}
                          disabled={deletingId === exam.id}
                          className="p-2 text-purple-300/70 hover:text-rose-400 rounded-xl hover:bg-rose-500/10 transition-all disabled:opacity-50"
                          title="Remove Exam Target"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Configured Subjects & Selected Topics Summary */}
                  {exam.subjects && exam.subjects.length > 0 && (
                    <div className="border-t border-white/10 pt-3 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-purple-300/80 flex items-center gap-1.5">
                        <BookOpen size={12} /> Selected Subjects & Chapters ({exam.subjects.length}):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {exam.subjects.map((subj: any) => (
                          <div
                            key={subj.id || subj.name}
                            className="rounded-xl bg-black/30 border border-white/10 px-3 py-1.5 text-xs text-purple-200/90 font-medium"
                          >
                            <span className="font-bold text-white">{subj.name}</span>
                            {subj.topics && subj.topics.length > 0 && (
                              <span className="text-[10px] text-purple-300/70 ml-1 font-mono">
                                ({subj.topics.length} chapters)
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {editingExam && (
          <EditExamModal
            exam={editingExam}
            onClose={() => setEditingExam(null)}
            onUpdated={load}
          />
        )}
      </main>
    </div>
  );
}

