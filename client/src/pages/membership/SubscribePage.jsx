import { useQuery } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { ArrowLeft, Check, Clock, Copy, Info } from 'lucide-react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormField';
import { ImageUpload } from '../../components/ui/ImageUpload';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { useMembership } from '../../hooks/useMembership';
import { PAYMENT_METHODS } from '../../lib/constants';
import { formatDate, formatPKR } from '../../lib/format';
import { planService } from '../../services/plan.service';
import { subscriptionService } from '../../services/subscription.service';

function PaymentMethodPicker({ value, onChange, error }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-fg-soft">1. Send payment to</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {PAYMENT_METHODS.map((method) => {
          const selected = value === method.value;
          return (
            <label
              key={method.value}
              className={clsx(
                'relative cursor-pointer rounded-xl border-2 p-4 transition-colors',
                selected ? 'border-brand-400 bg-brand-400/10' : 'border-line hover:border-line-strong',
              )}
            >
              <input type="radio" name="paymentMethod" value={method.value} checked={selected} onChange={() => onChange(method.value)} className="sr-only" />
              <span className="font-semibold text-fg">{method.label}</span>
              {selected && (
                <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-brand-400 text-ink-950">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
              )}
            </label>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-sm text-red-400">{error}</p>}
    </fieldset>
  );
}

function AccountDetails({ method, amount }) {
  const details = PAYMENT_METHODS.find((m) => m.value === method);
  if (!details) return null;
  const copy = async () => {
    await navigator.clipboard?.writeText(details.account.replace(/\s/g, ''));
    toast.success('Account number copied');
  };
  return (
    <div className="rounded-xl bg-ink-950 p-5 text-white">
      <p className="text-sm text-ink-400">Send exactly</p>
      <p className="text-2xl font-semibold text-brand-400">{formatPKR(amount)}</p>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
        <div>
          <p className="text-sm text-ink-400">{details.label} account · {details.holder}</p>
          <p className="font-mono text-lg tracking-wide">{details.account}</p>
        </div>
        <Button variant="outline" size="sm" icon={Copy} onClick={copy}>
          Copy
        </Button>
      </div>
    </div>
  );
}

export default function SubscribePage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const plan = useQuery({ queryKey: ['plans', planId], queryFn: () => planService.get(planId) });
  const membership = useMembership();
  const form = useForm({ paymentMethod: 'jazzcash', transactionId: '', receipt: null });

  const subscribe = useApiMutation((values) => subscriptionService.create({ ...values, plan: planId }), {
    form,
    invalidate: [['subscriptions']],
    successMessage: 'Payment submitted! We will verify it shortly.',
    onSuccess: () => navigate('/account/membership'),
  });

  if (plan.isLoading || membership.isLoading) return <PageLoader />;
  if (plan.isError) return <ErrorState error={plan.error} onRetry={plan.refetch} className="min-h-[50vh]" />;

  const { data } = plan;
  const { current, pending } = membership;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Button to="/membership" variant="ghost" size="sm" icon={ArrowLeft} className="-ml-3">
        All plans
      </Button>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg">Join the {data.name} plan</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {pending ? (
            <Alert tone="warning" icon={Clock} title="You already have a payment under review" action={<Button to="/account/membership" size="sm" variant="secondary">View status</Button>}>
              Wait for your {pending.planSnapshot.name} request to be reviewed before submitting another one.
            </Alert>
          ) : (
            <Card>
              <form
                className="space-y-6"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!form.values.receipt) {
                    form.setErrors({ receipt: 'Please upload your payment receipt' });
                    return;
                  }
                  subscribe.mutate(form.values);
                }}
              >
                {current && (
                  <Alert tone="info" icon={Info}>
                    Your current membership runs until {formatDate(current.endDate)}. This plan will start right after it.
                  </Alert>
                )}
                <PaymentMethodPicker value={form.values.paymentMethod} onChange={(v) => form.setValue('paymentMethod', v)} error={form.errors.paymentMethod} />
                <AccountDetails method={form.values.paymentMethod} amount={data.price} />

                <div className="space-y-4 border-t border-line pt-6">
                  <p className="text-sm font-medium text-fg-soft">2. Confirm your payment</p>
                  <Input label="Transaction ID" required placeholder="e.g. 48213377" hint="Shown on your payment confirmation" {...form.register('transactionId')} />
                  <ImageUpload
                    label="Payment receipt"
                    required
                    hint="Screenshot of the successful transfer. Only our admins can see it."
                    onChange={(file) => form.setValue('receipt', file)}
                    error={form.errors.receipt}
                  />
                </div>

                <Button type="submit" size="lg" className="w-full" loading={subscribe.isPending}>
                  Submit payment for review
                </Button>
              </form>
            </Card>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-ink-950 p-6 text-white">
            <p className="text-sm text-ink-400">Selected plan</p>
            <p className="mt-1 font-display text-3xl font-bold uppercase">{data.name}</p>
            <p className="mt-4 text-3xl font-semibold">{formatPKR(data.price)}</p>
            <p className="text-sm text-ink-400">
              for {data.durationMonths} month{data.durationMonths > 1 ? 's' : ''}
            </p>
            <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-6 text-sm">
              {data.features.map((feature) => (
                <li key={feature} className="flex gap-2.5 text-ink-200">
                  <Check className="mt-0.5 size-4 shrink-0 text-brand-400" aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
