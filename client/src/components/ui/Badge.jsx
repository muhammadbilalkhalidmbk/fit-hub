import { clsx } from 'clsx';

const TONES = {
  neutral: 'bg-surface-3 text-fg-soft ring-white/10',
  brand: 'bg-brand-400/15 text-brand-300 ring-brand-600/25',
  success: 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/30',
  warning: 'bg-amber-500/10 text-amber-300 ring-amber-400/30',
  danger: 'bg-red-500/10 text-red-400 ring-red-400/30',
  info: 'bg-sky-500/10 text-sky-300 ring-sky-400/30',
  dark: 'bg-ink-950/85 text-white ring-white/15 backdrop-blur-sm',
};

export function Badge({ tone = 'neutral', icon: Icon, className, children }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        TONES[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-3.5" aria-hidden="true" />}
      {children}
    </span>
  );
}

const STATUS = {
  pending: ['warning', 'Pending'],
  processing: ['info', 'Processing'],
  confirmed: ['info', 'Confirmed'],
  shipped: ['info', 'Shipped'],
  active: ['success', 'Active'],
  approved: ['success', 'Approved'],
  completed: ['success', 'Completed'],
  delivered: ['success', 'Delivered'],
  cancelled: ['danger', 'Cancelled'],
  declined: ['danger', 'Declined'],
  rejected: ['danger', 'Rejected'],
  suspended: ['danger', 'Suspended'],
  expired: ['neutral', 'Expired'],
  inactive: ['neutral', 'Inactive'],
  hidden: ['neutral', 'Hidden'],
};

const DOT = {
  success: 'bg-emerald-500',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  info: 'bg-sky-500',
  neutral: 'bg-ink-400',
};

/** Status pill: always a text label plus a dot, never colour alone. */
export function StatusBadge({ status, className }) {
  const [tone, label] = STATUS[status] ?? ['neutral', status];
  return (
    <Badge tone={tone} className={className}>
      <span className={clsx('size-1.5 rounded-full', DOT[tone])} aria-hidden="true" />
      {label}
    </Badge>
  );
}
