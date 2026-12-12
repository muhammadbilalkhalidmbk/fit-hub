import { clsx } from 'clsx';
import { Fragment } from 'react';

const ITEMS = ['Strength', 'Cardio', 'CrossFit', 'Personal training', 'Yoga', 'Boxing', 'AI coach', 'Nutrition', 'Supplements'];

/** Slanted lime band of scrolling training disciplines along the bottom of the hero. */
export function HeroTicker({ reducedMotion }) {
  // The list is rendered twice so the -50% marquee loops seamlessly.
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="relative z-10 -mx-4 -rotate-[1.5deg] bg-brand-400 py-3 shadow-[0_0_60px_rgba(163,230,53,0.35)] sm:py-4" aria-hidden="true">
      <div className={clsx('flex w-max items-center', !reducedMotion && 'animate-marquee')}>
        {row.map((item, i) => (
          <Fragment key={i}>
            <span className="px-6 font-display text-2xl font-bold tracking-wide whitespace-nowrap text-ink-950 uppercase sm:text-3xl">
              {item}
            </span>
            <span className="text-xl text-ink-950/70">✦</span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
