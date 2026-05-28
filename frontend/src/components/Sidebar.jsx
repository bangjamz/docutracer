import { NavLink } from "react-router-dom";
import { FileEdit, History, Layers, Settings as SettingsIcon, FileText } from "lucide-react";
import { useSettings } from "../lib/SettingsContext";

const navItems = [
  { to: "/", label: "Workspace", icon: FileEdit, testId: "nav-workspace" },
  { to: "/history", label: "Riwayat Dokumen", icon: History, testId: "nav-history" },
  { to: "/templates", label: "Template Library", icon: Layers, testId: "nav-templates" },
  { to: "/settings", label: "Pengaturan", icon: SettingsIcon, testId: "nav-settings" },
];

export default function Sidebar() {
  const { settings } = useSettings();
  return (
    <aside
      className="hidden md:flex w-[260px] h-full flex-col border-r border-slate-200 bg-white"
      data-testid="app-sidebar"
    >
      <div className="px-6 py-6 border-b border-slate-100 flex items-center gap-3">
        {settings?.logo_base64 ? (
          <img
            src={settings.logo_base64}
            alt="Logo"
            className="h-10 w-10 object-contain rounded"
            data-testid="sidebar-logo"
          />
        ) : (
          <div
            className="h-10 w-10 rounded flex items-center justify-center text-white font-serif font-bold text-lg"
            style={{ background: "var(--color-primary)" }}
          >
            <FileText size={20} />
          </div>
        )}
        <div className="leading-tight">
          <div className="font-serif font-bold text-base text-slate-900 tracking-tight">
            Dokutrace
          </div>
          <div className="text-xs text-slate-500 -mt-0.5">Maker</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" data-testid="sidebar-nav">
        {navItems.map(({ to, label, icon: Icon, testId }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            data-testid={testId}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-colors ${
                isActive
                  ? "bg-slate-100 text-slate-900 font-medium border-l-2 border-[var(--color-primary)] pl-[10px]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`
            }
          >
            <Icon size={17} strokeWidth={1.6} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="px-6 py-4 border-t border-slate-100">
        {settings?.campus_name && (
          <div className="text-xs text-slate-500 mb-2 truncate" data-testid="sidebar-campus">
            {settings.campus_name}
          </div>
        )}
        <div className="text-[11px] text-slate-400">
          Dokutrace Maker
          <br />
          <span className="text-slate-400">© bangjamz, 2026</span>
        </div>
      </div>
    </aside>
  );
}
