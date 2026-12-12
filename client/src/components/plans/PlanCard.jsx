import { clsx } from 'clsx';
import { Check, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatPKR } from '../../lib/format';
import { Button } from '../ui/Button';

/** Membership plan card. The "popular" plan is rendered dark to stand out. */
export function PlanCard({ plan }) {
  const { user } = useAuth();
  const featured = plan.isPopular;
  const perMonth = Math.round(plan.price / plan.durationMonths);
  const duration = plan.durationMonths === 1 ? 'month' : `${plan.durationMonths} months`;

  let cta;
  if (!user) {
    cta = { to: `/login?redirect=/membership/${plan._id}`, label: 'Log in to join' };
  } else if (user.role === 'customer') {
    cta = { to: `/membership/${plan._id}`, label: 'Choose plan' };
  }

  return (
    <article
      className={clsx(
        'card-hover relative flex flex-col rounded-3xl border p-7 shadow-sm',
        featured ? 'border-brand-400 bg-ink-950 text-white shadow-xl shadow-brand-400/10 lg:-my-4 lg:py-11' : 'border-line bg-surface text-fg',
      )}
    >
      {featured && (
        <span className="absolute -top-3 left-7 inline-flex items-center gap-1 rounded-full bg-brand-400 px-3 py-1 text-xs font-bold text-ink-950 uppercase">
          <Sparkles className="size-3.5" aria-hidden="true" /> Most popular
        </span>
      )}
      <h3 className={clsx('font-display text-3xl font-bold uppercase', featured ? 'text-white' : 'text-fg')}>{plan.name}</h3>
      <p className={clsx('mt-1 text-sm', featured ? 'text-ink-300' : 'text-muted')}>{plan.description}</p>

      <p className="mt-6 flex items-baseline gap-1.5">
        <span className="text-4xl font-semibold tracking-tight">{formatPKR(plan.price)}</span>
        <span className={featured ? 'text-ink-400' : 'text-muted'}>/ {duration}</span>
      </p>
      {plan.durationMonths > 1 && (
        <p className={clsx('mt-1 text-sm', featured ? 'text-brand-300' : 'text-brand-400')}>
          That's {formatPKR(perMonth)} per month
        </p>
      )}

      <ul className="mt-7 mb-8 space-y-3 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-start gap-3">
            <span
              className={clsx(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full',
                featured ? 'bg-brand-400 text-ink-950' : 'bg-brand-400/15 text-brand-300',
              )}
            >
              <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
            </span>
            <span className={featured ? 'text-ink-100' : 'text-fg-soft'}>{feature}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto">
        {cta ? (
          <Button to={cta.to} variant={featured ? 'primary' : 'dark'} size="lg" className="w-full">
            {cta.label}
          </Button>
        ) : (
          <p className={clsx('text-center text-sm', featured ? 'text-ink-400' : 'text-muted')}>
            Memberships are available for member accounts
          </p>
        )}
      </div>
    </article>
  );
}
