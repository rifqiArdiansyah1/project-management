"use client";

import { useEffect, useState } from "react";
import { Calendar, Loader2, Play, CheckCircle2, AlertCircle, Hash } from "lucide-react";
import { useParams } from "next/navigation";

export default function ProjectDetailsPage() {
  const params = useParams();
  const [project, setProject] = useState<any>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    success: boolean;
    message?: string;
    count?: number;
  } | null>(null);

  const fetchProject = () => {
    fetch(`/api/projects/${params.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setProject(data.project);
      });
  };

  useEffect(() => {
    fetchProject();
    // Poll for updates every 10 seconds to auto-update progress if webhook triggers
    const interval = setInterval(fetchProject, 10000);
    return () => clearInterval(interval);
  }, [params.id]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch(`/api/projects/${params.id}/sync`, { method: "POST" });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      setSyncResult({ success: true, count: data.syncedCount });
      fetchProject(); // Refresh tasks status
    } catch (err: any) {
      setSyncResult({ success: false, message: err.message });
    } finally {
      setSyncing(false);
    }
  };

  if (!project)
    return (
      <div className="flex justify-center p-12 text-center text-slate-500">
        <Loader2 className="animate-spin text-blue-500" />
      </div>
    );

  // Calculate Progress
  const totalTasks = project.tasks?.length || 0;
  const completedTasks = project.tasks?.filter((t: any) => t.status === "DONE").length || 0;
  const progressPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const circumference = 2 * Math.PI * 40; // r=40
  const strokeDashoffset = circumference - (progressPercentage / 100) * circumference;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header & Progress */}
      <div className="flex flex-col items-center justify-between gap-8 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm md:flex-row">
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-slate-900">{project.title}</h1>
          <p className="mt-2 max-w-2xl text-lg text-slate-500">{project.description}</p>

          <div className="mt-6 flex items-center gap-4">
            <button
              onClick={handleSync}
              disabled={syncing}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 font-medium text-white shadow-md shadow-slate-200 transition-all hover:bg-slate-800 active:scale-95 disabled:opacity-50"
            >
              {syncing ? <Loader2 size={18} className="animate-spin" /> : <Calendar size={18} />}
              {syncing ? "Syncing..." : "Sync to Calendar"}
            </button>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-500">
              Webhook URL:{" "}
              <span className="font-mono text-slate-900 select-all">/api/webhooks/github</span>
            </div>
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
          <div className="absolute flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-slate-900">{progressPercentage}%</span>
            <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Done
            </span>
          </div>
        </div>
      </div>

      {syncResult && (
        <div
          className={`flex items-center gap-3 rounded-2xl p-5 ${syncResult.success ? "border border-green-200 bg-green-50 text-green-800" : "border border-red-200 bg-red-50 text-red-800"}`}
        >
          {syncResult.success ? (
            <CheckCircle2 size={20} className="text-green-600" />
          ) : (
            <AlertCircle size={20} className="text-red-600" />
          )}
          <p className="font-medium">
            {syncResult.success
              ? `Successfully synced ${syncResult.count} tasks to your Google Calendar! Check your calendar to start working.`
              : `Sync failed: ${syncResult.message}`}
          </p>
        </div>
      )}

      {/* Task List / Timeline */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900">Task Roadmap</h3>
          <p className="text-sm font-medium text-slate-500">Commit message e.g. "Fixes #123"</p>
        </div>

        <div className="space-y-3">
          {project.tasks?.map((task: any, index: number) => (
            <div
              key={task.id}
              className={`rounded-2xl border p-5 transition-all ${task.status === "DONE" ? "border-green-100 bg-green-50/50" : "border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm"}`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${task.status === "DONE" ? "border-green-500 bg-green-500 text-white" : "border-slate-300"}`}
                >
                  {task.status === "DONE" && <CheckCircle2 size={14} />}
                </div>

                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <p
                      className={`text-lg font-semibold ${task.status === "DONE" ? "text-slate-500 line-through" : "text-slate-900"}`}
                    >
                      {task.title}
                    </p>
                    <div className="flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-500">
                      <Hash size={12} />
                      {task.shortId}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold tracking-wide uppercase ${
                        task.status === "IN_PROGRESS"
                          ? "bg-blue-100 text-blue-700"
                          : task.status === "DONE"
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {task.status.replace("_", " ")}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold tracking-wide uppercase ${
                        task.difficulty === "HARD"
                          ? "bg-red-50 text-red-600"
                          : task.difficulty === "MEDIUM"
                            ? "bg-yellow-50 text-yellow-600"
                            : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      {task.difficulty}
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500">
                      {task.estimated} min
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
