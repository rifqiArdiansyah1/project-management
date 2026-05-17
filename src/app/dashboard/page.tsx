"use client";

import Link from "next/link";
import { Plus, Calendar, Clock, LayoutTemplate } from "lucide-react";
import { useEffect, useState } from "react";

export default function DashboardPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/projects")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setProjects(data.projects);
        }
        setLoading(false);
      });
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Projects</h1>
          <p className="mt-1 text-slate-500">Manage your active projects and milestones.</p>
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
        <div className="flex justify-center p-12">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/50 p-12 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-blue-500">
            <Plus size={32} />
          </div>
          <h3 className="mb-1 text-lg font-semibold text-slate-900">No projects yet</h3>
          <p className="mb-6 max-w-sm text-slate-500">
            Let AI help you break down your next big idea into manageable tasks.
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
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/dashboard/projects/${p.id}`}
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-transform group-hover:scale-110">
                <LayoutTemplate size={20} />
              </div>
              <h3 className="mb-2 truncate text-lg font-semibold text-slate-900">{p.title}</h3>
              <p className="mb-6 line-clamp-2 text-sm text-slate-500">{p.description}</p>

              <div className="flex items-center gap-4 border-t border-slate-100 pt-4 text-sm font-medium text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Clock size={16} className="text-slate-400" />
                  {p._count?.tasks || 0} Tasks
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar size={16} className="text-slate-400" />
                  {p._count?.milestones || 0} Milestones
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
