import { clsx } from 'clsx';

/**
 * KPI stat tile: sentence-case label, a semibold value and an optional hint.
 * The icon is decorative; colour never carries the meaning.
 */
export function StatCard({ label, value, hint, icon: Icon, className }) {
  return (
    <div className={clsx('card-hover rounded-2xl border border-line bg-surface p-5 shadow-sm', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon && (
          <span className="flex size-9 items-center justify-center rounded-lg bg-surface-3 text-fg-soft">
            <Icon className="size-4.5" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-fg">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Responsive row of stat tiles. */
export function StatGrid({ children, className }) {
  return <div className={clsx('stagger grid grid-cols-2 gap-4 lg:grid-cols-4', className)}>{children}</div>;
}
