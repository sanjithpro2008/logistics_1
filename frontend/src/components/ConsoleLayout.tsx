import { NavLink, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { apiMode } from '@/api/service';
import { Hills } from '@/components/Scenery';
import { TransitionLink } from '@/components/PageTransition';
import { cn } from '@/lib/format';

export type ConsoleTab = { to: string; label: string; end?: boolean };

/**
 * Shared shell for the Merchant, Transporter and Admin consoles.
 * Dusk top bar (logo, role tag, "Switch role") and a sticky row of pill tabs underneath,
 * so all three consoles look and behave the same.
 */
export function ConsoleLayout({ roleLabel, tabs, notice }: { roleLabel: string; tabs: ConsoleTab[]; notice?: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <div className="relative isolate min-h-screen bg-gradient-to-b from-[#e9e4f1] via-[#f5eeee] to-[#f8e8dc] bg-fixed">
      <Hills />
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-gradient-to-r from-[#14213d] via-[#2b2650] to-[#6a3858] px-4 text-white sm:px-6">
        {/* thin sunset line, echoing the launch screen sky */}
        <span className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-[#7c3a5c] via-[#c8643a] to-[#e6c46b]" aria-hidden="true" />
        <TransitionLink to="/" label="LoadLoop" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <img src="/logo.svg" alt="" className="h-7 w-7 rounded-md" />
          <span>
            Load<span className="text-orange-400">Loop</span>
          </span>
        </TransitionLink>
        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-amber-100 ring-1 ring-inset ring-white/20">{roleLabel}</span>
        <div className="ml-auto flex items-center gap-3">
          <span
            className={cn(
              'hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex',
              apiMode === 'mock' ? 'bg-amber-400/15 text-amber-300' : 'bg-success-300/15 text-success-200',
            )}
          >
            {apiMode === 'mock' ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
            {apiMode === 'mock' ? 'Mock mode' : 'Live API'}
          </span>
          <TransitionLink to="/" label="LoadLoop" className="text-sm text-slate-300 transition-colors hover:text-white">
            Switch role
          </TransitionLink>
        </div>
      </header>

      <nav className="sticky top-14 z-20 border-b border-brand-100 bg-white/80 backdrop-blur" aria-label={`${roleLabel} menu`}>
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-2.5 scroll-thin sm:px-6 lg:px-8">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  'shrink-0 rounded-full border px-4 py-1.5 text-sm transition duration-200',
                  isActive
                    ? 'border-transparent bg-gradient-to-r from-[#b0572f] to-[#7c3a5c] font-semibold text-white shadow-sm'
                    : 'border-slate-200 bg-white/70 text-navy-700 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50',
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        {/* keyed by address so every page plays its entrance animation */}
        <div key={pathname} className="ll-page">
          {notice}
          <Outlet />
        </div>
      </main>
    </div>
  );
}
