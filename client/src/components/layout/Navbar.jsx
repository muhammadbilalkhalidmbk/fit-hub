import { clsx } from 'clsx';
import { ArrowRight, Menu, ShoppingCart, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { PUBLIC_NAV } from '../../lib/constants';
import { Button } from '../ui/Button';
import { Logo } from './Logo';
import { MobileMenu } from './MobileMenu';
import { UserMenu } from './UserMenu';

const iconButton =
  'relative flex size-10 items-center justify-center rounded-lg text-ink-200 ring-1 ring-white/10 transition-colors duration-150 hover:bg-white/10 hover:text-white';

function CartButton() {
  const { count } = useCart();
  return (
    <Link to="/cart" className={iconButton} aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
      <ShoppingCart className="size-4.5" aria-hidden="true" />
      {count > 0 && (
        <span key={count} className="animate-pop absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-400 px-1 text-[11px] font-bold text-ink-950 ring-2 ring-ink-950">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}

/** Centered pill of page links; the current page is highlighted in white. */
function DesktopLinks() {
  return (
    <div className="hidden items-center gap-1 rounded-xl bg-white/5 p-1 ring-1 ring-white/10 lg:flex">
      {PUBLIC_NAV.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) =>
            clsx(
              'rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-all duration-200 xl:px-4',
              isActive ? 'bg-brand-400 text-ink-950 shadow-sm' : 'text-ink-300 hover:bg-white/5 hover:text-white',
            )
          }
        >
          {link.label}
        </NavLink>
      ))}
    </div>
  );
}

/**
 * Floating glass navbar. It is `fixed`, so the public layout reserves
 * `pt-nav` for it and dark hero sections slide underneath with `-mt-nav`.
 */
export function Navbar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const canShop = !user || user.role === 'customer';
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5 sm:pt-4">
        <nav
          aria-label="Main"
          className={clsx(
            'mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 rounded-2xl border bg-ink-950/90 pr-3 pl-4 backdrop-blur-xl transition-shadow duration-300 sm:pr-4 lg:grid lg:grid-cols-[1fr_auto_1fr]',
            scrolled || menuOpen ? 'border-white/10 shadow-2xl shadow-ink-950/30' : 'border-white/5 shadow-lg shadow-ink-950/10',
          )}
        >
          <Logo className="justify-self-start" />
          <DesktopLinks />

          <div className="flex items-center justify-end gap-2">
            {canShop && <CartButton />}
            {user ? (
              <UserMenu />
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button to="/login" variant="ghost-dark">
                  Log in
                </Button>
                <Button to="/register" iconRight={ArrowRight}>
                  Join now
                </Button>
              </div>
            )}
            <button
              type="button"
              className={clsx(iconButton, 'lg:hidden')}
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            >
              {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </nav>
      </header>

      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </>
  );
}
