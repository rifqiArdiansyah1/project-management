import { UserCircle } from "lucide-react";

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
      <div className="text-sm font-medium text-slate-500">
        Workspace / <span className="text-slate-900">Dashboard</span>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-900">Developer</p>
            <p className="text-xs text-slate-500">Free Plan</p>
          </div>
          <button className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 transition-colors hover:bg-slate-200">
            <UserCircle size={24} className="text-slate-600" />
          </button>
        </div>
      </div>
    </header>
  );
}
