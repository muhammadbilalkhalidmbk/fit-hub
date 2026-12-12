import { clsx } from 'clsx';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { getErrorMessage } from '../../lib/api';
import { Button } from './Button';

export function Spinner({ className }) {
  return <LoaderCircle className={clsx('size-6 animate-spin text-ink-400', className)} aria-hidden="true" />;
}

/** Centered loader for whole pages or sections. */
export function PageLoader({ label = 'Loading…', className }) {
  return (
    <div className={clsx('flex min-h-[40vh] flex-col items-center justify-center gap-3', className)} role="status">
      <Spinner className="size-8" />
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}

/** Friendly "nothing here yet" block with an optional call to action. */
export function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div className={clsx('flex flex-col items-center px-6 py-14 text-center', className)}>
      {Icon && (
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-surface-3 text-muted">
          <Icon className="size-7" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }) {
  return (
    <EmptyState
      icon={CircleAlert}
      title="We couldn't load this"
      description={getErrorMessage(error)}
      action={onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
      className={className}
    />
  );
}

/** Highlighted inline message (info / success / warning / danger). */
export function Alert({ tone = 'info', icon: Icon, title, children, action, className }) {
  const tones = {
    info: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
    success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    warning: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    danger: 'border-red-500/30 bg-red-500/10 text-red-300',
  };
  return (
    <div className={clsx('flex flex-wrap items-start gap-3 rounded-xl border p-4', tones[tone], className)}>
      {Icon && <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />}
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={clsx(title && 'mt-0.5', 'opacity-90')}>{children}</div>}
      </div>
      {action}
    </div>
  );
}
