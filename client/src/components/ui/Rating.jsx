import { clsx } from 'clsx';
import { Star } from 'lucide-react';

/** Read-only star rating, e.g. ★ 4.8 (12 reviews). */
export function RatingStars({ value = 0, count, size = 'sm', showValue = true, className }) {
  const iconSize = size === 'sm' ? 'size-3.5' : 'size-4.5';
  return (
    <span className={clsx('inline-flex items-center gap-1.5', className)}>
      <span className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={clsx(iconSize, star <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-surface-3 text-surface-3')}
          />
        ))}
      </span>
      <span className="sr-only">{`Rated ${value} out of 5`}</span>
      {showValue && (
        <span className="text-sm text-fg-soft">
          {count ? (
            <>
              <span className="font-semibold text-fg">{value.toFixed(1)}</span> ({count})
            </>
          ) : (
            'New'
          )}
        </span>
      )}
    </span>
  );
}

/** Interactive 1–5 star picker for reviews. */
export function StarInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star > 1 ? 's' : ''}`}
          onClick={() => onChange(star)}
          className="rounded-md p-1 transition-transform hover:scale-110"
        >
          <Star className={clsx('size-8', star <= value ? 'fill-amber-400 text-amber-400' : 'fill-surface-3 text-line-strong')} />
        </button>
      ))}
    </div>
  );
}
