import { clsx } from 'clsx';

/** Title row at the top of dashboard pages. */
export function PageHeader({ title, description, actions, className }) {
  return (
    <div className={clsx('mb-6 flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Heading block for marketing / public pages. */
export function SectionHeading({ eyebrow, title, description, align = 'left', className, children }) {
  return (
    <div className={clsx(align === 'center' && 'mx-auto text-center', 'max-w-2xl', className)}>
      {eyebrow && <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-brand-400 uppercase">{eyebrow}</p>}
      <h2 className="font-display text-4xl font-bold tracking-tight text-fg uppercase sm:text-5xl">{title}</h2>
      {description && <p className="mt-3 text-base leading-relaxed text-fg-soft">{description}</p>}
      {children}
    </div>
  );
}

/** Dark banner at the top of public listing pages. */
export function PageHero({ eyebrow, title, description, children }) {
  return (
    <section className="relative -mt-nav overflow-hidden bg-ink-950 pt-nav text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
        aria-hidden="true"
      />
      <div className="stagger relative mx-auto max-w-7xl px-4 pt-14 pb-12 sm:px-6 lg:px-8">
        {eyebrow && <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-brand-400 uppercase">{eyebrow}</p>}
        <h1 className="font-display text-5xl font-bold tracking-tight uppercase sm:text-6xl">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-base text-ink-300 sm:text-lg">{description}</p>}
        {children}
      </div>
    </section>
  );
}
