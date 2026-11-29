import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  Package,
  Layers,
  ShieldCheck,
  Undo2,
  Calculator,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  UserCog,
} from 'lucide-react';
import { cn } from '@/lib/format';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/trucks', label: 'Trucks on the Map', icon: Map },
  { to: '/loads', label: 'Available Loads', icon: Package },
  { to: '/combine', label: 'Combine Loads', icon: Layers },
  { to: '/safety', label: 'Load Safety Check', icon: ShieldCheck },
  { to: '/admin', label: 'Admin Console', icon: UserCog },
  { to: '/return-loads', label: 'Return Loads', icon: Undo2 },
  { to: '/cost', label: 'Transport Cost', icon: Calculator },
  { to: '/reports', label: 'Reports & Savings', icon: BarChart3 },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <aside
      className={cn(
        'flex h-full flex-col bg-navy-900 text-slate-300 transition-all duration-200',
        collapsed ? 'w-[68px]' : 'w-64',
      )}
    >
      <div className="flex items-center gap-3 px-4 py-5">
        <img src="/logo.svg" alt="LoadLoop" className="h-9 w-9 shrink-0 rounded-lg" />
        {!collapsed && (
          <div className="overflow-hidden">
            <p className="text-base font-bold tracking-tight text-white">LoadLoop</p>
            <p className="truncate text-[11px] text-slate-400">Freight Matching</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-2 scroll-thin">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white',
                  collapsed && 'justify-center',
                )
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <button
        onClick={onToggle}
        className="flex items-center justify-center gap-2 border-t border-navy-800 px-3 py-3 text-xs text-slate-400 transition-colors hover:bg-navy-800 hover:text-white"
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : (
          <>
            <ChevronLeft className="h-4 w-4" />
            Collapse
          </>
        )}
      </button>
    </aside>
  );
}
