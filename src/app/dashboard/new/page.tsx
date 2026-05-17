"use client";

import {
  Sparkles,
  ArrowRight,
  Loader2,
  Save,
  Clock,
  AlertTriangle,
  Trash2,
  Edit2,
} from "lucide-react";
import { useState, KeyboardEvent } from "react";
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

export default function NewProjectPage() {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [title, setTitle] = useState("");
  const [techStack, setTechStack] = useState<string[]>([]);
  const [techInput, setTechInput] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [milestones, setMilestones] = useState<GeneratedMilestone[] | null>(null);
  const [saving, setSaving] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate-roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Failed to generate");

      setMilestones(data.data.milestones);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToDatabase = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, milestones }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save project");

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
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

      router.push("/dashboard");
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

  if (milestones) {
    const totalMinutes = calculateTotalMinutes();
    const isOverload = totalMinutes > 2880; // more than 48 hours is heavy

    return (
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Review Roadmap</h1>
            <p className="mt-1 text-slate-500">
              Review the AI-generated tasks. You can edit the titles or time estimates before
              saving.
            </p>
          </div>
          <button
            onClick={handleSaveToDatabase}
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {saving ? "Saving..." : "Save Project"}
          </button>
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

        <div className="space-y-6">
          {milestones.map((milestone, mIndex) => (
            <div
              key={mIndex}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
                <input
                  value={milestone.title}
                  onChange={(e) => {
                    const newM = [...milestones];
                    newM[mIndex].title = e.target.value;
                    setMilestones(newM);
                  }}
                  className="w-full border-b border-transparent bg-transparent text-lg font-semibold text-slate-900 outline-none focus:border-slate-300"
                />
              </div>
              <div className="divide-y divide-slate-100">
                {milestone.tasks.map((task, tIndex) => (
                  <div key={tIndex} className="group p-6 transition-colors hover:bg-slate-50/50">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="mb-2 flex items-center gap-3">
                          <input
                            value={task.title}
                            onChange={(e) =>
                              handleTaskUpdate(mIndex, tIndex, "title", e.target.value)
                            }
                            className="flex-1 border-b border-transparent bg-transparent font-medium text-slate-900 outline-none focus:border-slate-300"
                          />
                          <select
                            value={task.difficulty}
                            onChange={(e) =>
                              handleTaskUpdate(mIndex, tIndex, "difficulty", e.target.value)
                            }
                            className={`cursor-pointer appearance-none rounded-full px-2.5 py-1 text-xs font-medium outline-none ${
                              task.difficulty === "EASY"
                                ? "bg-green-100 text-green-700"
                                : task.difficulty === "MEDIUM"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-red-100 text-red-700"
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
                          className="mb-3 w-full resize-none border-b border-transparent bg-transparent text-sm text-slate-600 outline-none focus:border-slate-300"
                          rows={2}
                        />
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <div className="flex items-center gap-1.5 rounded-lg border border-transparent bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-500 focus-within:border-slate-300">
                          <Clock size={14} />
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

  // Original Form
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Create New Project</h1>
        <p className="mt-1 text-slate-500">
          Describe your project, and AI will automatically break it down into milestones and daily
          tasks.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-slate-700">
                Project Title
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., E-Commerce Mobile App"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 transition-all outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Project Description & Tech Stack
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you want to build and the technologies you'll use..."
                rows={6}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                required
              />
              <p className="mt-2 text-xs text-slate-500">
                Tip: The more detailed your description, the more accurate the AI breakdown will be.
              </p>
            </div>

            {/* Tech Stack Tag Input */}
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Tech Stack <span className="text-slate-400">(opsional)</span>
              </label>
              <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500">
                {techStack.map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTech(tag)}
                      className="ml-0.5 text-blue-400 hover:text-blue-700"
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
                      ? "Next.js, PostgreSQL, Prisma... (Enter untuk tambah)"
                      : ""
                  }
                  className="min-w-[120px] flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            {/* Target Date */}
            <div>
              <label
                htmlFor="targetDate"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Target Selesai <span className="text-slate-400">(opsional, default 3 bulan)</span>
              </label>
              <input
                type="date"
                id="targetDate"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 transition-all outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-medium text-white shadow-md shadow-blue-200 transition-all hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                {loading ? "Generating Roadmap..." : "Generate AI Roadmap"}
                {!loading && <ArrowRight size={18} className="ml-1" />}
              </button>
            </div>
          </form>
        </div>

        <div className="border-t border-slate-100 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
              <Sparkles size={16} className="text-blue-600" />
            </div>
            <p className="text-sm text-slate-600">
              Powered by <span className="font-semibold text-slate-900">Gemini 2.5 Flash</span>. It
              takes about 10-15 seconds to generate the roadmap.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
