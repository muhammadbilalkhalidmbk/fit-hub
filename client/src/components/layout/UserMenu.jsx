import { ChevronDown, LayoutDashboard, LogOut, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME, ROLE_LABELS } from '../../lib/constants';
import { Avatar } from '../ui/Media';

/** Avatar button with a dropdown: dashboard, profile, log out. */
export function UserMenu() {
  const { user, profile, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'mousedown' && menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const home = ROLE_HOME[user.role];
  const handleLogout = () => {
    setOpen(false);
    logout(); // reloads the app on the home page
  };

  const itemClass =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors';

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className="flex h-10 items-center gap-2 rounded-lg py-1 pr-2.5 pl-1 text-white ring-1 ring-white/10 transition-colors duration-150 hover:bg-white/10"
      >
        <Avatar src={profile?.image} name={user.name} size="sm" />
        <span className="hidden max-w-28 truncate text-sm font-medium lg:block">{user.name.split(' ')[0]}</span>
        <ChevronDown className={`size-4 text-ink-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-50 mt-3 w-64 animate-fade-up rounded-2xl border border-line bg-surface p-2 shadow-2xl">
          <div className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
            <Avatar src={profile?.image} name={user.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-fg">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
              <span className="mt-1 inline-block rounded-full bg-ink-900 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-brand-400 uppercase">
                {ROLE_LABELS[user.role]}
              </span>
            </div>
          </div>
          <div className="mt-2 space-y-0.5">
            <Link role="menuitem" to={home} className={`${itemClass} text-fg-soft hover:bg-surface-3 hover:text-fg`} onClick={() => setOpen(false)}>
              <LayoutDashboard className="size-4" aria-hidden="true" /> Dashboard
            </Link>
            <Link role="menuitem" to={`${home}/profile`} className={`${itemClass} text-fg-soft hover:bg-surface-3 hover:text-fg`} onClick={() => setOpen(false)}>
              <UserRound className="size-4" aria-hidden="true" /> Profile settings
            </Link>
          </div>
          <div className="mt-2 border-t border-line pt-2">
            <button role="menuitem" type="button" onClick={handleLogout} className={`${itemClass} text-red-400 hover:bg-red-500/10 hover:text-red-400`}>
              <LogOut className="size-4" aria-hidden="true" /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
