import { clsx } from 'clsx';
import { LoaderCircle } from 'lucide-react';
import { Link } from 'react-router';

const VARIANTS = {
  primary: 'bg-brand-400 text-ink-950 shadow-sm hover:bg-brand-300',
  dark: 'bg-fg text-ink-950 shadow-sm hover:bg-white', // strong neutral button
  'on-brand': 'bg-ink-950 text-white shadow-sm hover:bg-ink-800', // for lime backgrounds
  'on-brand-soft': 'border border-ink-950/30 text-ink-950 hover:bg-ink-950/10',
  secondary: 'border border-line-strong bg-surface-2 text-fg shadow-sm hover:border-brand-400/60 hover:bg-surface-3',
  ghost: 'text-fg-soft hover:bg-surface-3',
  'ghost-dark': 'text-ink-200 hover:bg-white/10 hover:text-white', // ghost button on dark backgrounds
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-700',
  'danger-ghost': 'text-red-400 hover:bg-red-500/10',
  outline: 'border border-white/30 text-white hover:bg-white/10',
};

const SIZES = {
  sm: 'h-9 gap-1.5 px-3 text-sm',
  md: 'h-11 gap-2 px-4 text-sm',
  lg: 'h-12 gap-2 px-6 text-base',
};

const base =
  'inline-flex items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100';

/**
 * Renders a <button>, or a router <Link> when `to` is given.
 * `loading` shows a spinner and disables the button.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  disabled,
  to,
  type = 'button',
  className,
  children,
  ...props
}) {
  const classes = clsx(base, VARIANTS[variant], SIZES[size], className);
  const content = (
    <>
      {loading ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />
      )}
      {children}
      {IconRight && <IconRight className="size-4 shrink-0" aria-hidden="true" />}
    </>
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {content}
    </button>
  );
}

/** Square icon-only button; `label` is required for screen readers. */
export function IconButton({ icon: Icon, label, variant = 'ghost', size = 'md', className, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-lg transition-all duration-150 active:scale-90 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        size === 'sm' ? 'size-9' : 'size-11',
        className,
      )}
      {...props}
    >
      <Icon className="size-4.5" aria-hidden="true" />
    </button>
  );
}
