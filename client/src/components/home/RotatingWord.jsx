import { clsx } from 'clsx';
import { useEffect, useState } from 'react';

/**
 * Cycles through `words`, each one sliding up into place. All words share one
 * grid cell, so the line is always as wide as the longest word and nothing
 * jumps. Purely visual: give the heading its own screen-reader text.
 */
export function RotatingWord({ words, interval = 2600, paused = false, className }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearInterval(timer);
  }, [paused, interval, words.length]);

  return (
    <span className={clsx('inline-grid overflow-hidden py-[0.06em] align-baseline', className)}>
      {words.map((word, i) => {
        const offset = (i - index + words.length) % words.length; // 0 = current, last = previous
        return (
          <span
            key={word}
            className={clsx(
              'col-start-1 row-start-1 transition-all duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)]',
              offset === 0 && 'translate-y-0 opacity-100 blur-0',
              offset === words.length - 1 && '-translate-y-full opacity-0 blur-sm',
              offset !== 0 && offset !== words.length - 1 && 'translate-y-full opacity-0 blur-sm',
            )}
          >
            {word}
          </span>
        );
      })}
    </span>
  );
}
