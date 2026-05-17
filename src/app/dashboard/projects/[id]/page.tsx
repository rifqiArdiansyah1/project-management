"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Calendar,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Archive,
  ArrowLeft,
  BarChart3,
  Clock,
} from "lucide-react";
import { format, isPast } from "date-fns";
import { id as idLocale } from "date-fns/locale";

interface Task {
  id: string;
  title: string;
  status: "TODO" | "IN_PROGRESS" | "DONE" | "BLOCKED";
}

interface Milestone {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE" | "BLOCKED";
  estimatedHours: number;
  startDate: string;
  endDate: string;
  order: number;
  tasks: Task[];
}

interface Project {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED";
  techStack: string[];
  githubRepo: string | null;
  targetDate: string;
  startDate: string;
  milestones: Milestone[];
  _count: { milestones: number; healthChecks: number };
}

const STATUS_BADGE: Record<string, string> = {
  TODO: "bg-slate-100 text-slate-600",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  DONE: "bg-green-100 text-green-700",
  BLOCKED: "bg-red-100 text-red-600",
};

function calcMilestoneProgress(tasks: Task[]) {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((t) => t.status === "DONE").length / tasks.length) * 100);
}

function MilestoneCard({ milestone }: { milestone: Milestone }) {
  const [expanded, setExpanded] = useState(true);
  const progress = calcMilestoneProgress(milestone.tasks);
  const doneTasks = milestone.tasks.filter((t) => t.status === "DONE").length;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Milestone Header */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-4 p-5 text-left transition-colors hover:bg-slate-50"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-600">
          {milestone.order}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-slate-900">{milestone.title}</h3>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_BADGE[milestone.status]}`}
            >
              {milestone.status.replace("_", " ")}
            </span>
          </div>
          {/* Progress bar */}
          <div className="mt-2 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="shrink-0 text-xs font-medium text-slate-500">
              {doneTasks}/{milestone.tasks.length} tasks · {progress}%
            </span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-xs text-slate-400">
          <span className="hidden items-center gap-1 sm:flex">
            <Clock size={12} />
            {milestone.estimatedHours}h
          </span>
          {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </div>
      </button>

      {/* Task List */}
      {expanded && milestone.tasks.length > 0 && (
        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {milestone.tasks.map((task) => (
            <div key={task.id} className="flex items-center gap-3 px-5 py-3">
              <div
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                  task.status === "DONE"
                    ? "border-green-500 bg-green-500 text-white"
                    : "border-slate-300"
                }`}
              >
                {task.status === "DONE" && <CheckCircle2 size={12} />}
              </div>
              <span
                className={`flex-1 text-sm ${
                  task.status === "DONE" ? "text-slate-400 line-through" : "text-slate-700"
                }`}
              >
                {task.title}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[task.status]}`}
              >
                {task.status.replace("_", " ")}
              </span>
            </div>
          ))}
        </div>
      )}

      {expanded && milestone.tasks.length === 0 && (
        <p className="border-t border-slate-100 px-5 py-4 text-sm text-slate-400">
          No tasks yet in this milestone.
        </p>
      )}
    </div>
  );
}

function SkeletonDetail() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-6">
      <div className="h-8 w-1/2 rounded bg-slate-200" />
      <div className="h-4 w-3/4 rounded bg-slate-100" />
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-slate-200" />
        ))}
      </div>
      {[1, 2].map((i) => (
        <div key={i} className="h-32 rounded-2xl bg-slate-100" />
      ))}
    </div>
  );
}

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    message?: string;
    count?: number;
  } | null>(null);

  const fetchProject = useCallback(() => {
    fetch(`/api/projects/${params.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setProject(data.project);
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  useEffect(() => {
    fetchProject();
  }, [fetchProject]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch(`/api/projects/${params.id}/sync`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSyncResult({ success: true, count: data.syncedCount });
      fetchProject();
    } catch (err: unknown) {
      setSyncResult({
        success: false,
        message: err instanceof Error ? err.message : "Unknown error",
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleArchive = async () => {
    if (!confirm("Archive project ini? Project akan disembunyikan dari dashboard.")) return;
    setArchiving(true);
    try {
      const res = await fetch(`/api/projects/${params.id}`, { method: "DELETE" });
      if (res.ok) router.push("/dashboard");
    } finally {
      setArchiving(false);
    }
  };

  if (loading) return <SkeletonDetail />;
  if (!project)
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center text-slate-500">
        <AlertCircle size={32} className="mb-3 text-slate-300" />
        <p>Project tidak ditemukan.</p>
      </div>
    );

  // Calculate overall progress
  const allTasks = project.milestones.flatMap((m) => m.tasks);
  const totalTasks = allTasks.length;
  const doneTasks = allTasks.filter((t) => t.status === "DONE").length;
  const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const targetDate = new Date(project.targetDate);
  const isOverdue = isPast(targetDate) && project.status === "ACTIVE";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Back Button */}
      <button
        onClick={() => router.push("/dashboard")}
        className="flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
      >
        <ArrowLeft size={16} />
        Back to Dashboard
      </button>

      {/* Header Card */}
      <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm md:flex-row md:items-center">
        <div className="flex-1">
          <div className="mb-2 flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
            <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
              {project.status}
            </span>
          </div>
          <p className="text-slate-500">{project.description}</p>

          {/* Tech Stack */}
          {project.techStack?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}

          {/* Stats Row */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              <BarChart3 size={14} />
              {doneTasks}/{totalTasks} tasks done
            </span>
            <span
              className={`flex items-center gap-1.5 ${isOverdue ? "font-medium text-red-500" : ""}`}
            >
              <Calendar size={14} className={isOverdue ? "text-red-400" : ""} />
              Target: {format(targetDate, "d MMMM yyyy", { locale: idLocale })}
              {isOverdue && " (Overdue!)"}
            </span>
          </div>

          {/* Action buttons */}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={handleSync}
              disabled={syncing}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-50"
            >
              {syncing ? <Loader2 size={16} className="animate-spin" /> : <Calendar size={16} />}
              {syncing ? "Syncing..." : "Sync to Calendar"}
            </button>
            <button
              onClick={handleArchive}
              disabled={archiving}
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
            >
              {archiving ? <Loader2 size={16} className="animate-spin" /> : <Archive size={16} />}
              Archive
            </button>
          </div>
        </div>

        {/* Progress Ring */}
        <div className="relative flex shrink-0 items-center justify-center">
          <svg className="h-32 w-32 -rotate-90 transform">
            <circle
              className="text-slate-100"
              strokeWidth="10"
              stroke="currentColor"
              fill="transparent"
              r="40"
              cx="64"
              cy="64"
            />
            <circle
              className="text-blue-500 transition-all duration-1000 ease-out"
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
              r="40"
              cx="64"
              cy="64"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-2xl font-bold text-slate-900">{progress}%</span>
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Done
            </span>
          </div>
        </div>
      </div>

      {/* Sync Result Banner */}
      {syncResult && (
        <div
          className={`flex items-center gap-3 rounded-2xl border p-4 ${syncResult.success ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-800"}`}
        >
          {syncResult.success ? (
            <CheckCircle2 size={18} className="text-green-600" />
          ) : (
            <AlertCircle size={18} className="text-red-600" />
          )}
          <p className="text-sm font-medium">
            {syncResult.success
              ? `Berhasil sync ${syncResult.count} tasks ke Google Calendar!`
              : `Sync gagal: ${syncResult.message}`}
          </p>
        </div>
      )}

      {/* Milestones */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Milestones ({project.milestones.length})
        </h2>
        {project.milestones.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
            Belum ada milestone pada project ini.
          </p>
        ) : (
          <div className="space-y-4">
            {project.milestones.map((m) => (
              <MilestoneCard key={m.id} milestone={m} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
