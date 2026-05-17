import Link from "next/link";
import { LayoutDashboard, PlusSquare, CalendarDays, Settings } from "lucide-react";

export function Sidebar() {
  return (
    <aside className="flex h-screen w-64 flex-col bg-slate-900 p-4 text-slate-300">
      <div className="mt-2 mb-10 flex items-center gap-3 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500 font-bold text-white">
          PM
        </div>
        <span className="text-xl font-bold tracking-tight text-white">AutoPilot</span>
      </div>

      <nav className="flex-1 space-y-2">
        <Link
          href="/dashboard"
          className="flex items-center gap-3 rounded-lg bg-slate-800/50 px-3 py-2.5 text-white transition-colors hover:bg-slate-800"
        >
          <LayoutDashboard size={20} className="text-blue-400" />
          <span className="font-medium">My Projects</span>
        </Link>
        <Link
          href="/dashboard/new"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-800"
        >
          <PlusSquare size={20} />
          <span className="font-medium">New Project</span>
        </Link>
        <Link
          href="/dashboard/calendar"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-800"
        >
          <CalendarDays size={20} />
          <span className="font-medium">Calendar</span>
        </Link>
      </nav>

      <div className="mt-auto">
        <Link
          href="/dashboard/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-800"
        >
          <Settings size={20} />
          <span className="font-medium">Settings</span>
        </Link>
      </div>
    </aside>
  );
}
