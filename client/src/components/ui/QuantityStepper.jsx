import { Minus, Plus } from 'lucide-react';

/** − 2 + control for cart quantities. */
export function QuantityStepper({ value, min = 1, max, onChange, label = 'Quantity' }) {
  return (
    <div className="inline-flex h-10 items-center rounded-lg border border-line-strong bg-surface" role="group" aria-label={label}>
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label="Decrease quantity"
        className="flex size-10 items-center justify-center rounded-l-lg text-fg-soft transition-colors hover:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={max !== undefined && value >= max}
        aria-label="Increase quantity"
        className="flex size-10 items-center justify-center rounded-r-lg text-fg-soft transition-colors hover:bg-surface-3 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
