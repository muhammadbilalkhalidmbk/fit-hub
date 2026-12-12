import { clsx } from 'clsx';
import { ArrowUpRight, Sparkles, Star } from 'lucide-react';
import { Link } from 'react-router';
import { Avatar } from '../ui/Media';

const glass =
  'group rounded-2xl border border-white/15 bg-ink-950/45 p-4 text-white shadow-2xl shadow-black/40 backdrop-blur-xl transition-colors hover:border-brand-400/60';

/** Preview of the AI Coach: today's session with a progress bar. */
function CoachCard({ className, style }) {
  return (
    <Link to="/coach" className={clsx(glass, 'block w-64', className)} style={style}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex size-7 items-center justify-center rounded-lg bg-brand-400 text-ink-950">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          AI Coach
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-ink-300">
          <span className="size-1.5 rounded-full bg-brand-400" aria-hidden="true" /> Online
        </span>
      </div>
      <p className="mt-4 text-xs text-ink-400">Today&apos;s session</p>
      <p className="font-display text-2xl font-bold tracking-wide uppercase">Deadlift · 5 × 5</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-3/5 animate-grow rounded-full bg-gradient-to-r from-brand-500 to-brand-300" />
      </div>
      <p className="mt-2 flex items-center justify-between text-[11px] text-ink-300">
        3 of 5 sets done
        <span className="inline-flex items-center gap-0.5 font-semibold text-brand-300 group-hover:underline">
          Try it <ArrowUpRight className="size-3" aria-hidden="true" />
        </span>
      </p>
    </Link>
  );
}

/** Real rating of the platform's coaches. */
function CoachesCard({ trainers, className, style }) {
  const rated = trainers.filter((t) => t.rating.count > 0);
  if (rated.length === 0) return null;
  const average = rated.reduce((sum, t) => sum + t.rating.average, 0) / rated.length;

  return (
    <Link to="/trainers" className={clsx(glass, 'flex items-center gap-3', className)} style={style}>
      <div className="flex -space-x-2">
        {trainers.slice(0, 3).map((trainer) => (
          <Avatar key={trainer._id} src={trainer.image} name={trainer.user.name} size="sm" className="ring-2 ring-ink-900" />
        ))}
      </div>
      <div>
        <p className="flex items-center gap-1 text-sm font-semibold">
          <Star className="size-4 fill-amber-400 text-amber-400" aria-hidden="true" />
          {average.toFixed(1)} <span className="font-normal text-ink-300">coach rating</span>
        </p>
        <p className="text-[11px] text-ink-400">{trainers.length} certified trainers</p>
      </div>
    </Link>
  );
}

/** Floating glass cards over the video (large screens only). */
export function HeroCards({ trainers, reducedMotion, delay }) {
  const float = reducedMotion ? '' : 'animate-float';
  return (
    <div className="pointer-events-none absolute inset-0 hidden xl:block">
      <div className="absolute top-[24%] right-[3%] animate-rise" style={delay(5)}>
        <CoachCard className={clsx('pointer-events-auto', float)} />
      </div>
      <div className="absolute right-[24%] bottom-[24%] animate-rise" style={delay(6)}>
        <CoachesCard
          trainers={trainers}
          className={clsx('pointer-events-auto', float)}
          style={{ animationDelay: '-3s' }}
        />
      </div>
    </div>
  );
}
