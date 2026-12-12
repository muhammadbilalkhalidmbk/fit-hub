import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { Logo } from './Logo';

const COLUMNS = [
  {
    title: 'Explore',
    links: [
      { to: '/', label: 'Home' },
      { to: '/gyms', label: 'Partner gyms' },
      { to: '/trainers', label: 'Personal trainers' },
      { to: '/shop', label: 'Shop gear' },
      { to: '/membership', label: 'Membership plans' },
    ],
  },
  {
    title: 'Join FitHub',
    links: [
      { to: '/register/customer', label: 'Become a member' },
      { to: '/register/trainer', label: 'Coach on FitHub' },
      { to: '/register/seller', label: 'Sell on FitHub' },
      { to: '/login', label: 'Log in' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink-950 text-ink-400">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            One membership for partner gyms across Pakistan, certified personal trainers, and quality fitness gear —
            all in one place.
          </p>
          <ul className="mt-6 space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <Phone className="size-4 text-brand-400" aria-hidden="true" /> +92 300 1234567
            </li>
            <li className="flex items-center gap-2">
              <Mail className="size-4 text-brand-400" aria-hidden="true" /> support@fithub.pk
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="size-4 text-brand-400" aria-hidden="true" /> Lahore · Karachi · Islamabad
            </li>
          </ul>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <h2 className="text-sm font-semibold tracking-wide text-white uppercase">{column.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="inline-block transition-all duration-200 hover:translate-x-1 hover:text-brand-400">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-6 text-xs sm:px-6 lg:px-8">
          © {new Date().getFullYear()} FitHub. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
