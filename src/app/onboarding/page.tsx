"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/apiClient";
import { Sparkles, Mail, Key, ShieldCheck, BookOpen, Upload, ArrowRight, FileText, CheckCircle2 } from "lucide-react";

type Step = "email" | "otp" | "consent" | "examChoice" | "examCustom" | "examPreset" | "syllabus";

const CATEGORY_LABEL: Record<string, string> = {
  engineering: "⚙️ Engineering Entrance",
  medical: "🩺 Medical Entrance",
  civil_services: "🏛️ Civil Services & Defence",
  government: "📑 Government Recruitment",
  management: "📈 Management & CA",
  law: "⚖️ Law Entrance",
  university: "🎓 Central University Entrance",
  board: "📜 Board Examinations",
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // email/otp
  const [email, setEmail] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [isMinor, setIsMinor] = useState(false);
  const [parentEmail, setParentEmail] = useState("");

  // parental consent
  const [consentDevCode, setConsentDevCode] = useState<string | null>(null);
  const [consentCode, setConsentCode] = useState("");

  // exam
  const [examName, setExamName] = useState("");
  const [examDate, setExamDate] = useState("");
  const [examType, setExamType] = useState<string>("LEARN_SEQUENTIAL");
  const [presets, setPresets] = useState<any[]>([]);
  const [selectedPresetKey, setSelectedPresetKey] = useState<string | null>(null);

  // syllabus
  const [pastedText, setPastedText] = useState("");
  const [fileInfo, setFileInfo] = useState<{ base64: string; mediaType: string; name: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { user } = await api.me();
        if (user) {
          if (user.isMinor && !user.parentConsentGiven) {
            setIsMinor(true);
            setParentEmail(user.parentEmail ?? "");
            setStep("consent");
          } else {
            setStep("examChoice");
          }
        }
      } catch {
        // not signed in — stay on the email step
      }
    })();
  }, []);

  useEffect(() => {
    if (step === "examChoice" && presets.length === 0) {
      api.listExamPresets().then((res) => setPresets(res.presets)).catch(() => {});
    }
  }, [step]);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { devCode } = await api.requestOtp(email);
      setDevCode(devCode);
      setStep("otp");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.verifyOtp(email, code);
      if (isMinor) {
        await api.updateMe({ isMinor: true, parentEmail });
        const res = await api.requestParentConsent();
        setConsentDevCode(res.devCode);
        setStep("consent");
      } else {
        setStep("examChoice");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyConsent(e: React.FormEvent, codeOverride?: string) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.verifyParentConsent(codeOverride ?? consentCode);
      setStep("examChoice");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleExamNext(e: React.FormEvent) {
    e.preventDefault();
    if (!examName.trim() || !examDate) {
      setError("Add an exam name and date to continue");
      return;
    }
    setError(null);
    setStep("syllabus");
  }

  async function choosePreset(key: string) {
    setSelectedPresetKey(key);
    const preset = presets.find((p) => p.key === key);
    setExamName(preset?.label ?? "");
    setError(null);
  }

  async function confirmPresetDate(e: React.FormEvent) {
    e.preventDefault();
    if (!examDate || !selectedPresetKey) {
      setError("Pick an exam date to continue");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const { preset } = await api.getExamPreset(selectedPresetKey);
      let subjects = preset.subjects.map((s: any) => ({
        name: s.name,
        weightage: s.weightage,
        topics: s.topics.map((t: any) => ({
          chapter: t.chapter,
          baselineEstimatedHours: t.baselineEstimatedHours,
          importanceWeight: t.importanceWeight ?? (t.baselineEstimatedHours >= 2.5 ? 1.5 : 1.0),
        })),
      }));

      // REVISION MODE: Filter syllabus to give high weightage & important chapters required for revision
      if (examType === "REVISION_HIGH_YIELD") {
        subjects = subjects.map((s: any) => ({
          ...s,
          topics: s.topics.filter((t: any) => t.importanceWeight >= 1.2 || t.baselineEstimatedHours >= 2.5),
        }));
      }

      const draft = {
        examDateGuess: null,
        subjects,
        usedAi: false,
      };
      sessionStorage.setItem(
        "sp_onboarding_draft",
        JSON.stringify({ examName, examDate, examType, draft, notice: null })
      );
      router.push("/onboarding/review");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      setFileInfo({ base64, mediaType: file.type, name: file.name });
    };
    reader.readAsDataURL(file);
  }

  async function proceedToReview(useAi: boolean) {
    setError(null);
    setLoading(true);
    try {
      let draft;
      let notice: string | null = null;
      if (useAi && (pastedText.trim() || fileInfo)) {
        const res = await api.extractSyllabus({
          pastedText: pastedText.trim() || undefined,
          fileBase64: fileInfo?.base64,
          mediaType: fileInfo?.mediaType,
        });
        draft = res.draft;
        notice = res.notice ?? null;
        if (draft && draft.subjects && examType === "REVISION_HIGH_YIELD") {
          draft.subjects = draft.subjects.map((s: any) => ({
            ...s,
            topics: (s.topics || []).filter(
              (t: any) => (t.importanceWeight ?? 1.0) >= 1.2 || (t.baselineEstimatedHours ?? 2) >= 2.5
            ),
          }));
        }
      } else {
        draft = {
          examDateGuess: null,
          subjects: [{ name: "", topics: [{ chapter: "" }] }],
          usedAi: false,
        };
      }

      sessionStorage.setItem(
        "sp_onboarding_draft",
        JSON.stringify({ examName, examDate, examType, draft, notice })
      );
      router.push("/onboarding/review");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5 py-12 animate-fade-in">
      <div className="glass-card rounded-3xl p-8 shadow-2xl space-y-6 border border-line/80">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-brand to-purple-500 text-white shadow-md">
              <Sparkles size={16} />
            </div>
            <span className="font-display font-semibold text-lg text-ink">StudyPlanner</span>
          </div>
          <span className="rounded-full bg-brandsoft px-3 py-1 text-xs font-semibold text-brand">
            Quick Setup
          </span>
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {step === "email" && "Welcome! Sign in to get started"}
            {step === "otp" && "Verify Your Identity"}
            {step === "consent" && "Parental Verification"}
            {step === "examChoice" && "Target Exam Setup"}
            {step === "examCustom" && "Custom Exam Setup"}
            {step === "examPreset" && "Target Exam Date"}
            {step === "syllabus" && "Syllabus & Topics"}
          </h1>
          <p className="mt-1 text-xs text-inkmuted">
            {step === "email" && "Enter your email to receive a secure one-time passcode."}
            {step === "otp" && `Enter 6-digit OTP sent to ${email}`}
            {step === "consent" && "Minor account requires one-time parental consent confirmation."}
            {step === "examChoice" && "Choose a supported target exam or define custom parameters."}
            {step === "examCustom" && "Set custom exam target date and topic syllabus."}
            {step === "examPreset" && "Confirm your target exam date to generate study allocation."}
            {step === "syllabus" && "Upload or paste syllabus to let AI extract chapters automatically."}
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border border-feasred/20 bg-red-50/50 p-3.5 text-xs font-semibold text-feasred animate-slide-up">
            {error}
          </div>
        )}

        {step === "email" && (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-3.5 text-inkmuted" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full rounded-2xl border border-line bg-paper/80 pl-10 pr-4 py-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all font-medium text-ink"
                />
              </div>
            </div>
            <button
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-purple-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              <span>{loading ? "Sending Passcode..." : "Continue with Email"}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            {devCode && (
              <div className="rounded-xl border border-brand/20 bg-brandsoft/40 p-3 text-xs font-medium text-ink">
                Dev Mode Passcode: <b className="font-mono text-brand text-sm ml-1">{devCode}</b>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">6-Digit Passcode</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-2xl border border-line bg-paper/80 px-4 py-3 font-mono text-xl tracking-[0.3em] text-center outline-none focus:border-brand transition-all text-ink"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-inkmuted cursor-pointer">
              <input
                type="checkbox"
                checked={isMinor}
                onChange={(e) => setIsMinor(e.target.checked)}
                className="rounded accent-brand"
              />
              <span>I am under 18 years old (requires parental consent)</span>
            </label>
            {isMinor && (
              <div className="space-y-1.5 animate-slide-up">
                <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Parent Email</label>
                <input
                  required
                  type="email"
                  value={parentEmail}
                  onChange={(e) => setParentEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="w-full rounded-2xl border border-line bg-paper/80 px-4 py-3 text-sm outline-none focus:border-brand"
                />
              </div>
            )}
            <button
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              <span>{loading ? "Verifying..." : "Verify & Sign In"}</span>
              <CheckCircle2 size={16} />
            </button>
          </form>
        )}

        {step === "consent" && (
          <form onSubmit={handleVerifyConsent} className="space-y-4">
            {consentDevCode && (
              <div className="rounded-xl border border-brand/20 bg-brandsoft/40 p-3 text-xs font-medium text-ink">
                Dev Mode Parent Passcode: <b className="font-mono text-brand text-sm ml-1">{consentDevCode}</b>
              </div>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Parental Consent Code</label>
              <input
                required
                value={consentCode}
                onChange={(e) => {
                  const v = e.target.value;
                  setConsentCode(v);
                  if (v.length === 6 && !loading) {
                    setTimeout(() => handleVerifyConsent({ preventDefault: () => {} } as React.FormEvent, v), 50);
                  }
                }}
                placeholder="123456"
                className="w-full rounded-2xl border border-line bg-paper/80 px-4 py-3 font-mono text-xl tracking-[0.3em] text-center outline-none focus:border-brand"
              />
            </div>
            <button
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-all hover:scale-[1.02] disabled:opacity-50"
            >
              <span>{loading ? "Confirming..." : "Confirm Consent"}</span>
            </button>
          </form>
        )}

        {step === "examChoice" && (
          <div className="space-y-5">
            <div className="space-y-4">
              {["engineering", "medical", "civil_services", "government", "management", "law", "university", "board"].map((cat) => {
                const inCat = presets.filter((p) => p.category === cat);
                if (inCat.length === 0) return null;
                return (
                  <div key={cat} className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-inkmuted">
                      {CATEGORY_LABEL[cat]}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {inCat.map((p) => (
                        <button
                          key={p.key}
                          onClick={() => {
                            choosePreset(p.key);
                            setStep("examPreset");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-line/80 bg-paper/80 px-4 py-2 text-xs font-semibold text-ink shadow-sm transition-all hover:border-brand hover:bg-brandsoft hover:text-brand hover:scale-105"
                        >
                          <BookOpen size={13} />
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-line/60" /></div>
              <div className="relative flex justify-center text-[10px] uppercase"><span className="bg-panel px-2 text-inkmuted font-semibold">Or</span></div>
            </div>

            <button
              onClick={() => {
                setSelectedPresetKey(null);
                setExamName("");
                setStep("examCustom");
              }}
              className="w-full rounded-2xl border border-dashed border-brand/30 bg-brandsoft/20 p-3.5 text-center text-xs font-semibold text-brand transition-all hover:bg-brandsoft/50"
            >
              + Define Custom Exam & Syllabus
            </button>

            <button
              onClick={() => router.push("/today")}
              className="w-full text-center text-xs font-semibold text-inkmuted hover:text-ink transition-colors"
            >
              Skip Setup for Now →
            </button>
          </div>
        )}

        {step === "examPreset" && (
          <form onSubmit={confirmPresetDate} className="space-y-4">
            <div className="rounded-2xl border border-line bg-paper/60 p-4">
              <p className="text-xs font-semibold text-brand uppercase tracking-wider">Selected Preset</p>
              <p className="text-lg font-bold text-ink mt-0.5">{examName}</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Exam Target Date</label>
              <input
                required
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-2xl border border-line bg-paper/80 px-4 py-3 font-mono text-sm outline-none focus:border-brand"
              />
            </div>

            {/* Strategy Mode Picker asked at date selection time */}
            <div className="space-y-2 pt-2 border-t border-line/60">
              <label className="text-xs font-bold text-ink uppercase tracking-wider">
                Select Strategy Mode (2 Ways to Schedule)
              </label>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setExamType("LEARN_SEQUENTIAL")}
                  className={`rounded-2xl p-3 border text-left transition-all ${
                    examType === "LEARN_SEQUENTIAL"
                      ? "bg-purple-600 border-purple-400 text-white shadow-md"
                      : "bg-paper border-line text-inkmuted hover:border-brand"
                  }`}
                >
                  <div className="font-bold text-xs">🟢 Order-Wise Learn Daily</div>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    Gives full syllabus chapters in textbook order with star marks for important chapters.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setExamType("REVISION_HIGH_YIELD")}
                  className={`rounded-2xl p-3 border text-left transition-all ${
                    examType === "REVISION_HIGH_YIELD"
                      ? "bg-purple-600 border-purple-400 text-white shadow-md"
                      : "bg-paper border-line text-inkmuted hover:border-brand"
                  }`}
                >
                  <div className="font-bold text-xs">⚡ High-Yield Focus First (Revision)</div>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    Gives & prioritizes high weightage & important chapters required for revision.
                  </p>
                </button>
              </div>
            </div>

            <button
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-all hover:scale-[1.02] disabled:opacity-50"
            >
              <span>{loading ? "Preloading Chapters..." : "Generate Syllabus Baseline"}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        )}

        {step === "examCustom" && (
          <form onSubmit={handleExamNext} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Exam Title</label>
              <input
                required
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                placeholder="e.g. Midterm Final Exam"
                className="w-full rounded-2xl border border-line bg-paper/80 px-4 py-3 text-sm outline-none focus:border-brand"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Target Date</label>
              <input
                required
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-2xl border border-line bg-paper/80 px-4 py-3 font-mono text-sm outline-none focus:border-brand"
              />
            </div>

            {/* Strategy Mode Picker asked at date selection time */}
            <div className="space-y-2 pt-2 border-t border-line/60">
              <label className="text-xs font-bold text-ink uppercase tracking-wider">
                Select Strategy Mode (2 Ways to Schedule)
              </label>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setExamType("LEARN_SEQUENTIAL")}
                  className={`rounded-2xl p-3 border text-left transition-all ${
                    examType === "LEARN_SEQUENTIAL"
                      ? "bg-purple-600 border-purple-400 text-white shadow-md"
                      : "bg-paper border-line text-inkmuted hover:border-brand"
                  }`}
                >
                  <div className="font-bold text-xs">🟢 Order-Wise Learn Daily</div>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    Gives full syllabus chapters in textbook order with star marks for important chapters.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setExamType("REVISION_HIGH_YIELD")}
                  className={`rounded-2xl p-3 border text-left transition-all ${
                    examType === "REVISION_HIGH_YIELD"
                      ? "bg-purple-600 border-purple-400 text-white shadow-md"
                      : "bg-paper border-line text-inkmuted hover:border-brand"
                  }`}
                >
                  <div className="font-bold text-xs">⚡ High-Yield Focus First (Revision)</div>
                  <p className="text-[11px] opacity-80 mt-0.5">
                    Gives & prioritizes high weightage & important chapters required for revision.
                  </p>
                </button>
              </div>
            </div>
            <button className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-all hover:scale-[1.02]">
              <span>Next: Add Syllabus</span>
              <ArrowRight size={16} />
            </button>
          </form>
        )}

        {step === "syllabus" && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Upload PDF / Image</label>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={onFileChange}
                className="w-full rounded-2xl border border-line bg-paper/80 p-3 text-xs text-inkmuted file:mr-3 file:rounded-xl file:border-0 file:bg-brandsoft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-brand"
              />
              {fileInfo && <p className="text-xs font-semibold text-teal flex items-center gap-1 mt-1"><FileText size={13} /> {fileInfo.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-inkmuted uppercase tracking-wider">Or Paste Syllabus Text</label>
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                rows={5}
                placeholder={"Physics:\n1. Kinematics\n2. Work & Energy\n\nChemistry:\n1. Atomic Structure"}
                className="w-full rounded-2xl border border-line bg-paper/80 p-3.5 text-xs outline-none focus:border-brand font-mono"
              />
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => proceedToReview(true)}
                disabled={loading || (!pastedText.trim() && !fileInfo)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand to-purple-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition-all hover:scale-[1.02] disabled:opacity-40"
              >
                <Sparkles size={16} />
                <span>{loading ? "AI Parsing..." : "Extract Syllabus with AI"}</span>
              </button>
              <button
                onClick={() => proceedToReview(false)}
                disabled={loading}
                className="w-full rounded-2xl border border-line bg-panel p-3 text-xs font-semibold text-inkmuted hover:text-ink transition-colors"
              >
                Skip AI Extraction (Manual Entry)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

