import { clsx } from 'clsx';
import { Dumbbell } from 'lucide-react';
import { Link } from 'react-router';

export function Logo({ dark = true, className }) {
  return (
    <Link to="/" className={clsx('inline-flex items-center gap-2', className)} aria-label="FitHub home">
      <span className="flex size-9 items-center justify-center rounded-lg bg-brand-400 text-ink-950">
        <Dumbbell className="size-5" aria-hidden="true" />
      </span>
      <span className={clsx('font-display text-2xl font-bold tracking-wide uppercase', dark ? 'text-white' : 'text-fg')}>
        Fit<span className={dark ? 'text-brand-400' : 'text-brand-400'}>Hub</span>
      </span>
    </Link>
  );
}
