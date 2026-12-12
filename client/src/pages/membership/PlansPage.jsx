import { useQuery } from '@tanstack/react-query';
import { Clock, Crown } from 'lucide-react';
import { PlanCard } from '../../components/plans/PlanCard';
import { Button } from '../../components/ui/Button';
import { Alert, EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { PageHero } from '../../components/ui/PageHeader';
import { useMembership } from '../../hooks/useMembership';
import { formatDate } from '../../lib/format';
import { planService } from '../../services/plan.service';

const FAQ = [
  {
    q: 'How do I pay?',
    a: 'Send the plan amount via JazzCash, Easypaisa or bank transfer, then upload a screenshot of the receipt with the transaction ID. Our team verifies payments within 24 hours.',
  },
  {
    q: 'When does my membership start?',
    a: 'As soon as your payment is approved. If you renew while a membership is still active, the new one starts the day the current one ends — you never lose days.',
  },
  {
    q: 'What does the membership include?',
    a: 'Unlimited visits to every FitHub partner gym and the ability to book any personal trainer on the platform (sessions are paid to the trainer).',
  },
];

function MembershipStatus() {
  const { current, pending } = useMembership();
  if (pending) {
    return (
      <Alert tone="warning" icon={Clock} title="Payment under review" action={<Button to="/account/membership" size="sm" variant="secondary">View status</Button>}>
        Your {pending.planSnapshot.name} request is being verified. You'll get access as soon as it's approved.
      </Alert>
    );
  }
  if (current) {
    return (
      <Alert tone="success" icon={Crown} title={`You're on the ${current.planSnapshot.name} plan`}>
        Active until {formatDate(current.endDate)}. Renew any time — the new plan starts when this one ends.
      </Alert>
    );
  }
  return null;
}

export default function PlansPage() {
  const plans = useQuery({ queryKey: ['plans'], queryFn: () => planService.list() });

  return (
    <>
      <PageHero
        eyebrow="Membership"
        title="One plan. Every gym."
        description="Choose how long you want to commit — every plan includes all partner gyms and trainer booking."
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <MembershipStatus />

        {plans.isLoading ? (
          <PageLoader />
        ) : plans.isError ? (
          <ErrorState error={plans.error} onRetry={plans.refetch} />
        ) : plans.data.length === 0 ? (
          <EmptyState icon={Crown} title="No plans available right now" description="Please check back soon." />
        ) : (
          <div className="stagger mt-12 grid items-start gap-8 lg:grid-cols-3">
            {plans.data.map((plan) => (
              <PlanCard key={plan._id} plan={plan} />
            ))}
          </div>
        )}

        <section className="mx-auto mt-24 max-w-3xl">
          <h2 className="text-center font-display text-4xl font-bold text-fg uppercase">Questions</h2>
          <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-surface">
            {FAQ.map((item) => (
              <details key={item.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium text-fg">
                  {item.q}
                  <span className="text-xl text-ink-400 transition-transform group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-fg-soft">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
