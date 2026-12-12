import { clsx } from 'clsx';

/** White surface with an optional header row (title, description, actions). */
export function Card({ title, description, actions, padded = true, className, children }) {
  return (
    <section className={clsx('min-w-0 rounded-2xl border border-line bg-surface shadow-sm', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <div>
            {title && <h2 className="text-base font-semibold text-fg">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={clsx(padded && 'p-5 sm:p-6')}>{children}</div>
    </section>
  );
}
