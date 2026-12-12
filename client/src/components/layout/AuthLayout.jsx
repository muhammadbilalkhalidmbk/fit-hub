import { Check } from 'lucide-react';
import heroImage from '../../assets/hero.jpg';

const HIGHLIGHTS = ['Every partner gym, one membership', 'Certified trainers, online or in person', 'Supplements & gear, cash on delivery'];

/** Split-screen layout for the login and register pages (slides under the floating navbar). */
export function AuthLayout({ title, subtitle, children, wide = false }) {
  return (
    <div className="-mt-nav grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <aside className="relative isolate hidden overflow-hidden bg-ink-950 px-12 pt-nav pb-12 text-white lg:flex lg:flex-col lg:justify-end">
        <img src={heroImage} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-30" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/80 to-ink-950/40" aria-hidden="true" />
        <p className="font-display text-5xl leading-none font-bold uppercase">
          Stronger <span className="text-brand-400">together.</span>
        </p>
        <ul className="mt-8 space-y-3">
          {HIGHLIGHTS.map((item) => (
            <li key={item} className="flex items-center gap-3 text-ink-200">
              <span className="flex size-6 items-center justify-center rounded-full bg-brand-400 text-ink-950">
                <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </aside>

      <div className="flex items-start justify-center px-4 pt-28 pb-12 sm:px-8 lg:items-center">
        <div className={wide ? 'w-full max-w-2xl' : 'w-full max-w-md'}>
          <h1 className="text-3xl font-semibold tracking-tight text-fg">{title}</h1>
          {subtitle && <p className="mt-2 text-fg-soft">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
