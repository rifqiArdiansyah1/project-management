"use client";

import Link from "next/link";
import { Plus, Calendar, BarChart3, LayoutTemplate, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { formatDistanceToNow, isPast } from "date-fns";
import { id as idLocale } from "date-fns/locale";

interface Project {
  id: string;
  name: string;
  description: string;
  status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED";
  targetDate: string;
  milestones: Array<{
    tasks: Array<{ status: string }>;
  }>;
  _count: { milestones: number; healthChecks: number };
}

const STATUS_CONFIG = {
  ACTIVE: { label: "Active", className: "bg-green-100 text-green-700" },
  PAUSED: { label: "Paused", className: "bg-yellow-100 text-yellow-700" },
  COMPLETED: { label: "Completed", className: "bg-blue-100 text-blue-700" },
  ARCHIVED: { label: "Archived", className: "bg-slate-100 text-slate-500" },
};

function calcProgress(milestones: Project["milestones"]) {
  const allTasks = milestones.flatMap((m) => m.tasks);
  if (allTasks.length === 0) return 0;
  const done = allTasks.filter((t) => t.status === "DONE").length;
  return Math.round((done / allTasks.length) * 100);
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-4 h-10 w-10 rounded-xl bg-slate-200" />
      <div className="mb-2 h-5 w-3/4 rounded bg-slate-200" />
      <div className="mb-1 h-4 w-full rounded bg-slate-100" />
      <div className="mb-6 h-4 w-5/6 rounded bg-slate-100" />
      <div className="mb-3 h-2 w-full rounded-full bg-slate-200" />
      <div className="mt-4 flex gap-4 border-t border-slate-100 pt-4">
        <div className="h-4 w-16 rounded bg-slate-200" />
        <div className="h-4 w-20 rounded bg-slate-200" />
      </div>
    </div>
  );
}

function ProjectCard({ p }: { p: Project }) {
  const progress = calcProgress(p.milestones);
  const status = STATUS_CONFIG[p.status] ?? STATUS_CONFIG.ACTIVE;
  const targetDate = new Date(p.targetDate);
  const isOverdue = isPast(targetDate) && p.status === "ACTIVE";
  const timeLabel = formatDistanceToNow(targetDate, { addSuffix: true, locale: idLocale });

  return (
    <Link
      href={`/dashboard/projects/${p.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-blue-200 hover:shadow-md"
    >
      <div className="mb-4 flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-transform group-hover:scale-110">
          <LayoutTemplate size={20} />
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>
          {status.label}
        </span>
      </div>

      <h3 className="mb-1 truncate text-lg font-semibold text-slate-900">{p.name}</h3>
      <p className="mb-4 line-clamp-2 flex-1 text-sm text-slate-500">{p.description}</p>

      {/* Progress Bar */}
      <div className="mb-4">
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1">
            <BarChart3 size={12} />
            Progress
          </span>
          <span className="font-semibold text-slate-700">{progress}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-blue-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center gap-4 border-t border-slate-100 pt-4 text-sm text-slate-500">
        <div className="flex items-center gap-1.5">
          <Clock size={14} className="text-slate-400" />
          <span>{p._count.milestones} milestones</span>
        </div>
        <div
          className={`ml-auto flex items-center gap-1.5 ${isOverdue ? "font-medium text-red-500" : ""}`}
        >
          <Calendar size={14} className={isOverdue ? "text-red-400" : "text-slate-400"} />
          <span>{timeLabel}</span>
        </div>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/projects")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setProjects(data.projects);
      })
      .finally(() => setLoading(false));
  }, []);

  const activeProjects = projects.filter((p) => p.status !== "ARCHIVED");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Projects</h1>
          <p className="mt-1 text-slate-500">
            {loading
              ? "Loading..."
              : `${activeProjects.length} active project${activeProjects.length !== 1 ? "s" : ""}`}
          </p>
        </div>
        <Link
          href="/dashboard/new"
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white shadow-sm shadow-blue-200 transition-colors hover:bg-blue-700"
        >
          <Plus size={18} />
          New Project
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : activeProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 p-12 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-500">
            <Plus size={32} />
          </div>
          <h3 className="mb-1 text-lg font-semibold text-slate-900">No projects yet</h3>
          <p className="mb-6 max-w-sm text-slate-500">
            Let AI help you break down your next big idea into manageable milestones and tasks.
          </p>
          <Link
            href="/dashboard/new"
            className="rounded-lg bg-slate-900 px-6 py-2.5 font-medium text-white transition-colors hover:bg-slate-800"
          >
            Create Your First Project
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {activeProjects.map((p) => (
            <ProjectCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}
