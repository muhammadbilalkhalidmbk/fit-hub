import { useQuery } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Bot, ClipboardCheck, Send } from 'lucide-react';
import { useState } from 'react';
import { FormattedText } from '../../components/ai/FormattedText';
import { MemberGate } from '../../components/ai/MemberGate';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, PageLoader } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/FormField';
import { PageHeader } from '../../components/ui/PageHeader';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { formatDate } from '../../lib/format';
import { aiService } from '../../services/ai.service';

/** A row of pill buttons acting as a single-choice question. */
function Choice({ label, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-fg-soft">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={clsx(
              'h-10 min-w-12 rounded-lg border px-4 text-sm font-medium transition-colors',
              value === option.value ? 'border-brand-400 bg-brand-400 text-ink-950' : 'border-line bg-surface text-fg-soft hover:border-line-strong',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function CheckinForm({ checkin, onDone }) {
  const form = useForm({
    workoutDone: checkin.workoutDone ?? null,
    dietFollowed: checkin.dietFollowed ?? null,
    sleepHours: checkin.sleepHours ?? 7,
    energyLevel: checkin.energyLevel ?? null,
    waterMl: checkin.waterMl || '',
    notes: checkin.notes ?? '',
  });
  const submit = useApiMutation(aiService.submitCheckin, {
    form,
    invalidate: [['ai']],
    successMessage: 'Check-in saved',
    onSuccess: onDone,
  });
  const complete = form.values.workoutDone !== null && form.values.dietFollowed && form.values.energyLevel;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit.mutate(form.values);
      }}
      className="space-y-5"
    >
      <Choice label="Did you complete your workout?" value={form.values.workoutDone} onChange={(v) => form.setValue('workoutDone', v)} options={[{ value: true, label: 'Yes' }, { value: false, label: 'No' }]} />
      <Choice
        label="Did you follow your diet?"
        value={form.values.dietFollowed}
        onChange={(v) => form.setValue('dietFollowed', v)}
        options={[
          { value: 'yes', label: 'Yes' },
          { value: 'partly', label: 'Partly' },
          { value: 'no', label: 'No' },
        ]}
      />
      <Choice label="How is your energy? (1 = very low, 5 = great)" value={form.values.energyLevel} onChange={(v) => form.setValue('energyLevel', v)} options={[1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="How many hours did you sleep?" type="number" min="0" max="24" step="0.5" {...form.register('sleepHours')} />
        <Input label="Water today (ml)" type="number" min="0" step="250" hint="Pre-filled from your water tracker" {...form.register('waterMl')} />
      </div>
      <Textarea label="Anything else? (optional)" rows={2} maxLength={500} placeholder="e.g. knee felt sore, ate out for dinner" {...form.register('notes')} />
      <Button type="submit" size="lg" icon={Send} disabled={!complete} loading={submit.isPending} className="w-full">
        {checkin.status === 'completed' ? 'Update check-in' : 'Submit check-in'}
      </Button>
    </form>
  );
}

function Checkins() {
  const today = useQuery({ queryKey: ['ai', 'checkin', 'today'], queryFn: aiService.todayCheckin });
  const history = useQuery({ queryKey: ['ai', 'checkins'], queryFn: aiService.checkins });
  const [editing, setEditing] = useState(false);
  if (today.isLoading) return <PageLoader />;

  const checkin = today.data;
  const done = checkin.status === 'completed';

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Card>
          <div className="flex gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-400/10 text-brand-400">
              <Bot className="size-5" aria-hidden="true" />
            </span>
            <p className="pt-2 text-fg-soft">{checkin.prompt}</p>
          </div>
        </Card>

        {done && checkin.aiMessage && (
          <Card title="Your coach says">
            <FormattedText text={checkin.aiMessage} />
          </Card>
        )}

        {(!done || editing) && (
          <Card title="Today's check-in">
            <CheckinForm key={checkin.updatedAt} checkin={checkin} onDone={() => setEditing(false)} />
          </Card>
        )}
        {done && !editing && (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            Update today&apos;s answers
          </Button>
        )}
      </div>

      <Card title="Recent check-ins">
        {!history.data?.some((c) => c.status === 'completed') ? (
          <EmptyState icon={ClipboardCheck} title="No check-ins yet" className="py-6" />
        ) : (
          <ul className="divide-y divide-line">
            {history.data
              .filter((c) => c.status === 'completed')
              .map((c) => (
                <li key={c._id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-fg">{formatDate(c.date)}</span>
                    <StatusBadge status={c.workoutDone ? 'completed' : 'pending'} />
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Diet {c.dietFollowed} · sleep {c.sleepHours} h · energy {c.energyLevel}/5 · water {(c.waterMl / 1000).toFixed(1)} L
                  </p>
                </li>
              ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export default function CheckinsPage() {
  return (
    <>
      <PageHeader title="Daily check-in" description="A quick daily follow-up so your coach can keep you on track." />
      <MemberGate title="Daily AI follow-ups" description="Members get a personalised daily check-in and feedback based on their progress.">
        <Checkins />
      </MemberGate>
    </>
  );
}
