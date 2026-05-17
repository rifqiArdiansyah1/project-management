"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { LayoutDashboard, PlusSquare, CalendarDays, Settings, LogOut } from "lucide-react";

export function Sidebar() {
  const { data: session } = useSession();

  return (
    <aside className="flex h-screen w-64 flex-col bg-slate-900 p-4 text-slate-300">
      <div className="mt-2 mb-10 flex items-center gap-3 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500 font-bold text-white">
          DP
        </div>
        <span className="text-xl font-bold tracking-tight text-white">DevPilot</span>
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

      <div className="mt-auto space-y-1">
        <Link
          href="/dashboard/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-800"
        >
          <Settings size={20} />
          <span className="font-medium">Settings</span>
        </Link>

        {/* User info + Logout */}
        <div className="mt-2 border-t border-slate-700 pt-3">
          {session?.user && (
            <div className="mb-2 flex items-center gap-3 rounded-lg px-3 py-2">
              {session.user.image ? (
                <img
                  src={session.user.image}
                  alt={session.user.name ?? "User"}
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-slate-600"
                />
              ) : (
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500 text-xs font-bold text-white">
                  {session.user.name?.[0]?.toUpperCase() ?? "U"}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{session.user.name}</p>
                <p className="truncate text-xs text-slate-400">{session.user.email}</p>
              </div>
            </div>
          )}
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-slate-300 transition-colors hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={20} />
            <span className="font-medium">Log Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
