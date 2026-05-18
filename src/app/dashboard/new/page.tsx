"use client";

import {
  Sparkles,
  ArrowRight,
  Loader2,
  Save,
  Clock,
  AlertTriangle,
  CheckCircle2,
  BrainCircuit,
  Database,
  Layout,
  Code2,
  RefreshCcw,
} from "lucide-react";
import { useState, KeyboardEvent, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

interface GeneratedTask {
  title: string;
  description: string;
  estimated: number;
  difficulty: "EASY" | "MEDIUM" | "HARD";
}

interface GeneratedMilestone {
  title: string;
  tasks: GeneratedTask[];
}

const LOADING_MESSAGES = [
  {
    icon: <BrainCircuit className="text-blue-500" size={24} />,
    text: "Menganalisis deskripsi proyek...",
  },
  {
    icon: <Code2 className="text-blue-500" size={24} />,
    text: "Mengevaluasi teknologi yang dipilih...",
  },
  { icon: <Layout className="text-blue-500" size={24} />, text: "Menyusun struktur milestone..." },
  {
    icon: <Clock className="text-blue-500" size={24} />,
    text: "Menghitung estimasi waktu pengerjaan...",
  },
  { icon: <Database className="text-blue-500" size={24} />, text: "Mempersiapkan hasil akhir..." },
];

export default function NewProjectPage() {
  const router = useRouter();

  // Wizard State
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);

  // Form State
  const [description, setDescription] = useState("");
  const [title, setTitle] = useState("");
  const [techStack, setTechStack] = useState<string[]>([]);
  const [techInput, setTechInput] = useState("");
  const [targetDate, setTargetDate] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [milestones, setMilestones] = useState<GeneratedMilestone[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Loading animation effect
  useEffect(() => {
    if (step !== 2) return;

    const interval = setInterval(() => {
      setLoadingMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [step]);

  const addTech = () => {
    const tag = techInput.trim();
    if (tag && !techStack.includes(tag)) {
      setTechStack((prev) => [...prev, tag]);
    }
    setTechInput("");
  };

  const removeTech = (tag: string) => {
    setTechStack((prev) => prev.filter((t) => t !== tag));
  };

  const handleTechKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTech();
    } else if (e.key === "Backspace" && !techInput && techStack.length > 0) {
      setTechStack((prev) => prev.slice(0, -1));
    }
  };

  const generateRoadmap = async () => {
    setStep(2);
    setError(null);
    setLoadingMsgIndex(0);

    // Cancel previous request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // Set a 30-second timeout
    const timeoutId = setTimeout(() => {
      abortController.abort();
    }, 30000);

    try {
      const res = await fetch("/api/generate-roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          techStack,
          targetDate: targetDate || undefined,
        }),
        signal: abortController.signal,
      });

      clearTimeout(timeoutId);

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate");
      }

      setMilestones(data.data.milestones);
      setStep(3);
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        setError("Permintaan terlalu lama. Silakan coba lagi.");
      } else {
        setError(err.message);
      }
      setStep(1); // Go back to step 1 on error
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError("Title dan Description wajib diisi.");
      return;
    }
    await generateRoadmap();
  };

  const handleRegenerate = async () => {
    await generateRoadmap();
  };

  const handleSaveToDatabase = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          techStack,
          targetDate: targetDate || undefined,
          milestones,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save project");

      setIsSuccess(true);
      // Wait for animation to complete before redirect
      setTimeout(() => {
        router.push("/dashboard");
      }, 1000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTaskUpdate = (
    mIndex: number,
    tIndex: number,
    field: keyof GeneratedTask,
    value: any
  ) => {
    if (!milestones) return;
    const newMilestones = [...milestones];
    newMilestones[mIndex].tasks[tIndex] = {
      ...newMilestones[mIndex].tasks[tIndex],
      [field]: value,
    };
    setMilestones(newMilestones);
  };

  const calculateTotalMinutes = () => {
    let total = 0;
    milestones?.forEach((m) => {
      m.tasks.forEach((t) => (total += t.estimated));
    });
    return total;
  };

  // --------------------------------------------------------
  // STEP 2: LOADING UI
  // --------------------------------------------------------
  if (step === 2) {
    const currentMsg = LOADING_MESSAGES[loadingMsgIndex];
    return (
      <div className="animate-in fade-in mx-auto flex max-w-2xl flex-col items-center justify-center py-24 text-center duration-500">
        <div className="relative mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-blue-50">
          <div className="absolute inset-0 animate-ping rounded-full bg-blue-100 opacity-75"></div>
          <Sparkles className="animate-pulse text-blue-600" size={40} />
        </div>

        <h2 className="mb-2 text-2xl font-bold tracking-tight text-slate-900">
          AI is crafting your roadmap
        </h2>
        <p className="mb-12 text-slate-500">
          Please wait while Gemini 2.5 Flash processes your project details...
        </p>

        <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-6 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50/50">
              {currentMsg.icon}
            </div>
            <div className="flex-1 text-left">
              <p className="animate-pulse font-medium text-slate-700 transition-all duration-500">
                {currentMsg.text}
              </p>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-blue-500 transition-all duration-500 ease-out"
              style={{ width: `${((loadingMsgIndex + 1) / LOADING_MESSAGES.length) * 100}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  // --------------------------------------------------------
  // STEP 3: REVIEW UI
  // --------------------------------------------------------
  if (step === 3 && milestones) {
    const totalMinutes = calculateTotalMinutes();
    const isOverload = totalMinutes > 2880; // more than 48 hours is heavy

    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 mx-auto max-w-4xl duration-500">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              <CheckCircle2 size={16} /> Step 3 of 3: Review
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Review Roadmap</h1>
            <p className="mt-2 text-lg text-slate-500">
              Review the AI-generated tasks. You can edit the titles or time estimates before
              saving.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setStep(1)}
              className="rounded-xl px-4 py-2.5 font-medium text-slate-600 transition-colors hover:bg-slate-100 active:scale-95"
            >
              Back to Edit
            </button>
            <button
              onClick={handleRegenerate}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 hover:text-blue-600 active:scale-95"
            >
              <RefreshCcw size={16} />
              Regenerate
            </button>
            <button
              onClick={handleSaveToDatabase}
              disabled={saving || isSuccess}
              className={`flex items-center gap-2 rounded-xl px-6 py-2.5 font-medium text-white shadow-md transition-all active:scale-[0.98] disabled:opacity-70 ${
                isSuccess
                  ? "bg-green-600 shadow-green-200 hover:bg-green-700"
                  : "bg-blue-600 shadow-blue-200 hover:bg-blue-700"
              }`}
            >
              {saving ? (
                <Loader2 size={18} className="animate-spin" />
              ) : isSuccess ? (
                <CheckCircle2 size={18} className="animate-in zoom-in duration-300" />
              ) : (
                <Save size={18} />
              )}
              {saving ? "Saving..." : isSuccess ? "Saved!" : "Save Project"}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {isOverload && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
            <AlertTriangle className="mt-0.5 shrink-0 text-orange-500" size={20} />
            <div>
              <h3 className="font-semibold text-orange-800">Heavy Workload Detected</h3>
              <p className="mt-1 text-sm text-orange-700">
                The estimated time for this project ({Math.round(totalMinutes / 60)} hours) is quite
                high. Consider reducing task estimates or breaking the project down into a smaller
                MVP to avoid burnout.
              </p>
            </div>
          </div>
        )}

        {/* Milestone Cards Summary */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Milestones</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{milestones.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Total Tasks</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {milestones.reduce((acc, m) => acc + m.tasks.length, 0)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Est. Hours</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {Math.round(totalMinutes / 60)}
            </p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 shadow-sm">
            <p className="text-sm font-medium text-blue-700">Predicted End</p>
            <p className="mt-1 text-lg font-bold text-blue-900">
              {targetDate ? targetDate : "Auto-calculated"}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {milestones.map((milestone, mIndex) => (
            <div
              key={mIndex}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-blue-200 hover:shadow-md"
            >
              <div className="border-b border-slate-200 bg-slate-50/50 px-6 py-4">
                <input
                  value={milestone.title}
                  onChange={(e) => {
                    const newM = [...milestones];
                    newM[mIndex].title = e.target.value;
                    setMilestones(newM);
                  }}
                  className="w-full border-b border-transparent bg-transparent text-xl font-semibold text-slate-900 transition-colors outline-none focus:border-blue-300"
                />
              </div>
              <div className="divide-y divide-slate-100">
                {milestone.tasks.map((task, tIndex) => (
                  <div key={tIndex} className="group p-6 transition-colors hover:bg-blue-50/30">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex-1">
                        <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-center">
                          <input
                            value={task.title}
                            onChange={(e) =>
                              handleTaskUpdate(mIndex, tIndex, "title", e.target.value)
                            }
                            className="flex-1 border-b border-transparent bg-transparent font-medium text-slate-900 transition-colors outline-none focus:border-blue-300"
                          />
                          <select
                            value={task.difficulty}
                            onChange={(e) =>
                              handleTaskUpdate(mIndex, tIndex, "difficulty", e.target.value)
                            }
                            className={`cursor-pointer appearance-none rounded-full px-3 py-1 text-xs font-semibold transition-colors outline-none ${
                              task.difficulty === "EASY"
                                ? "bg-green-100 text-green-700 hover:bg-green-200"
                                : task.difficulty === "MEDIUM"
                                  ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                                  : "bg-red-100 text-red-700 hover:bg-red-200"
                            }`}
                          >
                            <option value="EASY">EASY</option>
                            <option value="MEDIUM">MEDIUM</option>
                            <option value="HARD">HARD</option>
                          </select>
                        </div>
                        <textarea
                          value={task.description}
                          onChange={(e) =>
                            handleTaskUpdate(mIndex, tIndex, "description", e.target.value)
                          }
                          className="w-full resize-none border-b border-transparent bg-transparent text-sm text-slate-600 transition-colors outline-none focus:border-blue-300"
                          rows={2}
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                        <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 shadow-sm transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 hover:border-blue-300">
                          <Clock size={14} className="text-slate-400" />
                          <input
                            type="number"
                            value={task.estimated}
                            onChange={(e) =>
                              handleTaskUpdate(
                                mIndex,
                                tIndex,
                                "estimated",
                                parseInt(e.target.value) || 0
                              )
                            }
                            className="w-12 bg-transparent text-right outline-none"
                          />{" "}
                          min
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --------------------------------------------------------
  // STEP 1: FORM UI
  // --------------------------------------------------------
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 mx-auto max-w-3xl duration-500">
      <div className="mb-8">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
          <Sparkles size={16} /> Step 1 of 3: Details
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create New Project</h1>
        <p className="mt-2 text-lg text-slate-500">
          Describe your project, and our AI will automatically break it down into milestones and
          daily tasks.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-slate-700">
                Project Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., E-Commerce Mobile App"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                required
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Project Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you want to build in detail..."
                rows={5}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                required
              />
            </div>

            {/* Tech Stack Tag Input */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Tech Stack <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all focus-within:border-blue-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-500/10">
                {techStack.map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTech(tag)}
                      className="ml-1 text-slate-300 hover:text-white"
                    >
                      ×
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={handleTechKeyDown}
                  onBlur={addTech}
                  placeholder={
                    techStack.length === 0
                      ? "Next.js, PostgreSQL, Prisma... (Tekan Enter)"
                      : "Tambah teknologi..."
                  }
                  className="min-w-[200px] flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Target Date */}
            <div>
              <label
                htmlFor="targetDate"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Target Selesai <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                type="date"
                id="targetDate"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </div>

            <div className="pt-4">
              <button
                type="submit"
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 font-medium text-white shadow-md transition-all hover:bg-blue-600 hover:shadow-blue-500/25 active:scale-[0.98] sm:w-auto"
              >
                <Sparkles size={18} className="transition-transform group-hover:scale-110" />
                Generate AI Roadmap
                <ArrowRight
                  size={18}
                  className="ml-1 transition-transform group-hover:translate-x-1"
                />
              </button>
            </div>
          </form>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100">
              <Sparkles size={16} className="text-blue-600" />
            </div>
            <p className="text-sm text-slate-600">
              Powered by <span className="font-semibold text-slate-900">Gemini 2.5 Flash</span>.
              Mungkin memakan waktu 10-15 detik untuk men-generate milestone.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
