import { clsx } from 'clsx';

/** Horizontally scrollable table with consistent styling. */
export function Table({ children, className }) {
  return (
    <div className={clsx('relative overflow-x-auto last:rounded-b-[15px]', className)}>
      <table className="min-w-full divide-y divide-line text-sm">{children}</table>
    </div>
  );
}

export function Th({ children, className, align = 'left' }) {
  return (
    <th
      scope="col"
      className={clsx(
        'bg-surface-2 px-4 py-3 text-xs font-semibold tracking-wide whitespace-nowrap text-muted uppercase first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {children}
    </th>
  );
}

export function Td({ children, className, align = 'left' }) {
  return (
    <td
      className={clsx(
        'px-4 py-3.5 align-middle text-fg-soft tabular-nums first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6',
        align === 'right' && 'text-right',
        className,
      )}
    >
      {children}
    </td>
  );
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-line bg-surface">{children}</tbody>;
}
