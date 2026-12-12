import { useQuery } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { House, LogOut, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useAIStatus } from '../../hooks/useAIStatus';
import { DASHBOARD_NAV, ROLE_LABELS } from '../../lib/constants';
import { adminService } from '../../services/admin.service';
import { Avatar } from '../ui/Media';
import { Logo } from './Logo';

/** Counts shown as sidebar badges: admin approvals, or a member's due check-in. */
function useBadgeCounts(role) {
  const { data } = useQuery({ queryKey: ['admin', 'stats'], queryFn: adminService.stats, enabled: role === 'admin' });
  const { data: aiStatus } = useAIStatus();
  if (role === 'admin') return data?.pending ?? {};
  return { checkin: aiStatus?.checkinDue ? 1 : 0 };
}

function SidebarContent({ onNavigate }) {
  const { user, profile, logout } = useAuth();
  const pending = useBadgeCounts(user.role);


  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <p className="px-5 pt-2 pb-3 text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
        {ROLE_LABELS[user.role]} dashboard
      </p>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3" aria-label="Dashboard">
        {DASHBOARD_NAV[user.role].map(({ to, label, icon: Icon, end, badge, section }) =>
          section ? (
            <p key={section} className="px-3 pt-5 pb-2 text-[11px] font-semibold tracking-[0.18em] text-brand-400 uppercase">
              {section}
            </p>
          ) : (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              clsx(
                'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-all duration-200',
                isActive ? 'bg-brand-400 text-ink-950' : 'text-ink-300 hover:translate-x-1 hover:bg-white/5 hover:text-white',
              )
            }
          >
            <Icon className="size-4.5 shrink-0" aria-hidden="true" />
            <span className="flex-1">{label}</span>
            {badge && pending[badge] > 0 && (
              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-ink-950" aria-label={`${pending[badge]} pending`}>
                {pending[badge]}
              </span>
            )}
          </NavLink>
          ),
        )}
      </nav>

      <div className="space-y-1 border-t border-white/10 p-3">
        <Link
          to="/"
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-ink-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <House className="size-4" aria-hidden="true" /> Home
        </Link>
        <div className="flex items-center gap-3 rounded-lg px-3 py-2">
          <Avatar src={profile?.image} name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{user.name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex size-9 items-center justify-center rounded-lg text-ink-400 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

export function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-page">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-ink-950 lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-30 flex h-16 items-center justify-between bg-ink-950 px-4 lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex size-11 items-center justify-center rounded-lg text-ink-200 hover:bg-white/10"
          aria-label="Open navigation"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </div>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-ink-950/60" onClick={() => setDrawerOpen(false)} aria-label="Close navigation" />
          <aside className="absolute inset-y-0 left-0 w-72 animate-slide-in bg-ink-950 shadow-2xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute top-3 right-3 flex size-10 items-center justify-center rounded-lg text-ink-300 hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div key={pathname} className="animate-page">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
