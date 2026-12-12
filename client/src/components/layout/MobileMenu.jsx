import { clsx } from 'clsx';
import { ArrowRight, ChevronRight, LayoutDashboard } from 'lucide-react';
import { useEffect } from 'react';
import { NavLink } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { PUBLIC_NAV, ROLE_HOME } from '../../lib/constants';
import { Button } from '../ui/Button';

/** Full-screen navigation sheet for small screens (sits under the floating navbar). */
export function MobileMenu({ open, onClose }) {
  const { user } = useAuth();

  // Lock page scrolling and close on Escape while the menu is open.
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div id="mobile-menu" className="fixed inset-0 z-30 flex animate-fade-up flex-col bg-ink-950 px-4 pt-nav pb-6 lg:hidden">
      <nav aria-label="Mobile" className="mt-4 flex-1 overflow-y-auto">
        <ul className="stagger space-y-2">
          {PUBLIC_NAV.map(({ to, label, description, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-4 rounded-2xl border p-4 transition-colors',
                    isActive ? 'border-brand-400/40 bg-brand-400/10' : 'border-white/10 hover:bg-white/5',
                  )
                }
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/5 text-brand-400">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-2xl leading-tight font-bold text-white uppercase">{label}</span>
                  <span className="block text-sm text-ink-400">{description}</span>
                </span>
                <ChevronRight className="size-5 text-muted" aria-hidden="true" />
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid gap-2 border-t border-white/10 pt-4">
        {user ? (
          <Button to={ROLE_HOME[user.role]} size="lg" icon={LayoutDashboard}>
            Go to dashboard
          </Button>
        ) : (
          <>
            <Button to="/register" size="lg" iconRight={ArrowRight}>
              Join FitHub
            </Button>
            <Button to="/login" size="lg" variant="outline">
              Log in
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
