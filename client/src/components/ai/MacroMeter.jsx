import { clsx } from 'clsx';

/**
 * Consumed-vs-target meter. The fill carries the state (on track / over) and the
 * track is a lighter step of the same hue; numbers are always shown as text.
 */
export function MacroMeter({ label, consumed, target, unit = 'g', className }) {
  const value = Math.round(consumed ?? 0);
  const percent = target ? Math.min(100, (value / target) * 100) : 0;
  const over = target && value > target * 1.1;

  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-fg-soft">{label}</span>
        <span className="text-muted tabular-nums">
          <span className="font-semibold text-fg">{value.toLocaleString()}</span>
          {target ? ` / ${Math.round(target).toLocaleString()}` : ''} {unit}
          {over && <span className="ml-1.5 text-xs font-medium text-amber-300">over</span>}
        </span>
      </div>
      <div
        className={clsx('h-2 overflow-hidden rounded-full', over ? 'bg-amber-500/10' : 'bg-brand-400/15')}
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={target || 0}
        aria-valuenow={value}
      >
        <div
          className={clsx('h-full animate-grow rounded-full transition-[width] duration-500', over ? 'bg-amber-500' : 'bg-brand-500')}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

/** "Estimates only" note shown wherever AI produces numbers. */
export function AIDisclaimer({ children }) {
  return (
    <p className="text-xs leading-relaxed text-muted">
      {children ?? 'AI suggestions are estimates for general fitness guidance, not medical advice. Consult a doctor for medical conditions.'}
    </p>
  );
}
