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
  Plus,
  Circle,
  Pause,
  X,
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

// Cycle: TODO → IN_PROGRESS → DONE → TODO
const NEXT_STATUS: Record<Task["status"], Task["status"]> = {
  TODO: "IN_PROGRESS",
  IN_PROGRESS: "DONE",
  DONE: "TODO",
  BLOCKED: "TODO",
};

const STATUS_ICON: Record<string, React.ReactNode> = {
  TODO: <Circle size={16} className="text-slate-300" />,
  IN_PROGRESS: <Pause size={16} className="text-blue-500" />,
  DONE: <CheckCircle2 size={16} className="text-green-500" />,
  BLOCKED: <X size={16} className="text-red-400" />,
};

function calcMilestoneProgress(tasks: Task[]) {
  if (tasks.length === 0) return 0;
  return Math.round((tasks.filter((t) => t.status === "DONE").length / tasks.length) * 100);
}

// ─── Add Milestone Modal ──────────────────────────────────────────────────────
function AddMilestoneModal({
  projectId,
  onClose,
  onAdded,
}: {
  projectId: string;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedHours, setEstimatedHours] = useState(8);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, estimatedHours }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create milestone");
      onAdded();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-4 text-lg font-semibold text-slate-900">Tambah Milestone</h3>
        {error && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Judul *</label>
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="e.g., Setup Authentication"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Deskripsi</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Apa yang akan diselesaikan di milestone ini?"
              className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Estimasi Jam</label>
            <input
              type="number"
              min={1}
              max={200}
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              Tambah Milestone
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Milestone Card ───────────────────────────────────────────────────────────
function MilestoneCard({
  milestone,
  onTaskToggle,
}: {
  milestone: Milestone;
  onTaskToggle: (milestoneId: string, taskId: string, newStatus: Task["status"]) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const progress = calcMilestoneProgress(milestone.tasks);
  const doneTasks = milestone.tasks.filter((t) => t.status === "DONE").length;

  const handleToggle = async (task: Task) => {
    setTogglingId(task.id);
    const newStatus = NEXT_STATUS[task.status];
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        onTaskToggle(milestone.id, task.id, newStatus);
      }
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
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
          <div className="mt-2 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-500 transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="shrink-0 text-xs font-medium text-slate-500">
              {doneTasks}/{milestone.tasks.length} · {progress}%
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

      {expanded && (
        <div className="border-t border-slate-100">
          {milestone.tasks.length === 0 ? (
            <p className="px-5 py-4 text-sm text-slate-400">Belum ada task di milestone ini.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {milestone.tasks.map((task) => (
                <div key={task.id} className="flex items-center gap-3 px-5 py-3">
                  <button
                    onClick={() => handleToggle(task)}
                    disabled={togglingId === task.id}
                    title={`Status: ${task.status} → klik untuk ubah ke ${NEXT_STATUS[task.status]}`}
                    className="shrink-0 transition-transform hover:scale-110 disabled:opacity-40"
                  >
                    {togglingId === task.id ? (
                      <Loader2 size={16} className="animate-spin text-slate-400" />
                    ) : (
                      STATUS_ICON[task.status]
                    )}
                  </button>
                  <span
                    className={`flex-1 text-sm ${task.status === "DONE" ? "text-slate-400 line-through" : "text-slate-700"}`}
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
        </div>
      )}
    </div>
  );
}

// ─── Skeleton ────────────────────────────────────────────────────────────────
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

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [showAddMilestone, setShowAddMilestone] = useState(false);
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

  // Optimistic update — update task status di local state tanpa re-fetch
  const handleTaskToggle = (milestoneId: string, taskId: string, newStatus: Task["status"]) => {
    setProject((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id !== milestoneId
            ? m
            : {
                ...m,
                tasks: m.tasks.map((t) => (t.id !== taskId ? t : { ...t, status: newStatus })),
              }
        ),
      };
    });
  };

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
      {showAddMilestone && (
        <AddMilestoneModal
          projectId={project.id}
          onClose={() => setShowAddMilestone(false)}
          onAdded={fetchProject}
        />
      )}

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

      {/* Sync Result */}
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
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Milestones ({project.milestones.length})
          </h2>
          <button
            onClick={() => setShowAddMilestone(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Plus size={16} />
            Tambah Milestone
          </button>
        </div>

        {project.milestones.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <Plus size={28} className="mb-2 text-slate-300" />
            <p className="text-sm text-slate-400">Belum ada milestone. Tambahkan yang pertama!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {project.milestones.map((m) => (
              <MilestoneCard key={m.id} milestone={m} onTaskToggle={handleTaskToggle} />
            ))}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
        <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">
          Cara pakai toggle task:
        </p>
        <div className="flex flex-wrap gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Circle size={14} className="text-slate-300" /> TODO → klik untuk mulai
          </span>
          <span className="flex items-center gap-1.5">
            <Pause size={14} className="text-blue-500" /> IN PROGRESS → klik untuk selesaikan
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 size={14} className="text-green-500" /> DONE → klik untuk reset
          </span>
        </div>
      </div>
    </div>
  );
}
