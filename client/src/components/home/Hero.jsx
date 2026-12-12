import { ArrowRight, Pause, Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useCountUp } from '../../hooks/useCountUp';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { Button } from '../ui/Button';
import { HeroCards } from './HeroCards';
import { HeroTicker } from './HeroTicker';
import { HeroVideo } from './HeroVideo';
import { RotatingWord } from './RotatingWord';

/** Staggered entrance: each element rises in slightly after the previous one. */
const rise = (step) => ({ animationDelay: `${0.1 + step * 0.12}s` });

/** Fine film grain laid over the video for a richer, less "digital" look. */
const GRAIN = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
};

const WORDS = ['Harder.', 'Smarter.', 'Anywhere.'];

function Stat({ label, value, animate }) {
  const shown = useCountUp(value ?? 0, { enabled: animate && value != null });
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-ink-400 sm:text-sm">{label}</dt>
      <dd className="font-display text-3xl font-bold text-white tabular-nums sm:text-4xl">
        {value == null ? '—' : shown}
        <span className="text-brand-400">+</span>
      </dd>
    </div>
  );
}

export function Hero({ stats, trainers = [] }) {
  const reducedMotion = usePrefersReducedMotion();
  const [paused, setPaused] = useState(false);

  return (
    <section className="relative isolate -mt-nav flex min-h-svh flex-col overflow-hidden bg-ink-950 pt-nav text-white">
      <HeroVideo paused={paused} reducedMotion={reducedMotion} />

      {/* Overlays: readable text on the left, lime light on the athlete, grain, fade into the ticker. */}
      <div className="absolute inset-0 -z-10 bg-ink-950/60 md:bg-transparent" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink-950 via-ink-950/60 to-transparent md:via-ink-950/45" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-transparent via-40% to-ink-950/50" aria-hidden="true" />
      <div
        className="absolute top-[5%] right-[5%] -z-10 hidden size-[42rem] animate-glow rounded-full bg-[radial-gradient(circle,rgba(163,230,53,0.22),transparent_65%)] mix-blend-screen md:block"
        aria-hidden="true"
      />
      <div className="absolute -bottom-48 -left-48 -z-10 size-[38rem] rounded-full bg-brand-400/10 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.08] mix-blend-overlay" style={GRAIN} aria-hidden="true" />

      <HeroCards trainers={trainers} reducedMotion={reducedMotion} delay={rise} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 pt-6 pb-10 sm:px-6 lg:px-8">
        <Link
          to="/coach"
          style={rise(0)}
          className="group inline-flex w-fit animate-rise items-center gap-2.5 rounded-full border border-white/15 bg-white/5 py-1 pr-3.5 pl-1 text-xs font-medium text-ink-100 backdrop-blur-md transition-colors hover:border-brand-400/50"
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-400 px-2 py-0.5 font-bold text-ink-950">
            <Sparkles className="size-3" aria-hidden="true" /> New
          </span>
          AI Coach — personal plans in seconds
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>

        <h1 className="mt-6 font-display text-[clamp(2.75rem,min(13vw,13.5vh),9.5rem)] leading-[0.88] font-bold tracking-tight uppercase">
          <span className="sr-only">Train anywhere. One membership.</span>
          <span aria-hidden="true" style={rise(1)} className="block animate-rise">
            Train <RotatingWord words={WORDS} paused={reducedMotion} className="text-white" />
          </span>
          <span
            aria-hidden="true"
            style={rise(2)}
            className="block animate-rise drop-shadow-[0_0_40px_rgba(163,230,53,0.35)]"
          >
            <span
              className={`bg-[linear-gradient(110deg,var(--color-brand-400)_40%,var(--color-brand-100)_50%,var(--color-brand-400)_60%)] bg-[length:250%_100%] bg-clip-text text-transparent ${reducedMotion ? '' : 'animate-shimmer'}`}
            >
              One membership.
            </span>
          </span>
        </h1>

        <p style={rise(3)} className="mt-6 max-w-lg animate-rise text-base leading-relaxed text-ink-200 sm:text-lg">
          Every partner gym across Pakistan, certified personal trainers, an AI coach and the gear you need — all in one
          FitHub account.
        </p>

        <div style={rise(4)} className="mt-8 flex animate-rise flex-wrap gap-3">
          <Button
            to="/membership"
            size="lg"
            iconRight={ArrowRight}
            className="shadow-[0_0_40px_-6px_rgba(163,230,53,0.65)] hover:shadow-[0_0_50px_-4px_rgba(163,230,53,0.85)]"
          >
            Explore memberships
          </Button>
          <Button to="/trainers" size="lg" variant="outline" className="bg-white/5 backdrop-blur-md">
            Find a trainer
          </Button>
        </div>

        <dl style={rise(5)} className="mt-10 flex animate-rise flex-wrap gap-x-8 gap-y-4 sm:gap-x-10">
          {stats.map((stat, index) => (
            <div key={stat.label} className="flex items-center gap-8 sm:gap-10">
              {index > 0 && <span className="h-10 w-px bg-white/15" aria-hidden="true" />}
              <Stat label={stat.label} value={stat.value} animate={!reducedMotion} />
            </div>
          ))}
        </dl>
      </div>

      {!reducedMotion && (
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? 'Play background video' : 'Pause background video'}
          className="absolute right-4 bottom-36 z-20 flex size-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white backdrop-blur-md transition-colors hover:bg-white/15 sm:right-6 lg:right-8"
        >
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
        </button>
      )}

      <div className="pb-8">
        <HeroTicker reducedMotion={reducedMotion} />
      </div>
    </section>
  );
}
