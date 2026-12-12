import { useQuery, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Check, Dumbbell, History, RefreshCw, Timer, UserRoundCog } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { GeneratePlanDialog } from '../../components/ai/GeneratePlanDialog';
import { AIDisclaimer } from '../../components/ai/MacroMeter';
import { MemberGate } from '../../components/ai/MemberGate';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert, EmptyState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAIStatus } from '../../hooks/useAIStatus';
import { useApiMutation } from '../../hooks/useApiMutation';
import { getErrorMessage } from '../../lib/api';
import { formatDate, toDateTimeLocal } from '../../lib/format';
import { aiService } from '../../services/ai.service';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const STEPS = ['Reading your goal and experience…', 'Matching your equipment…', 'Planning recovery days…', 'Choosing safe exercises…', 'Writing form cues…'];
const todayKey = () => toDateTimeLocal(new Date()).slice(0, 10);

function ExerciseCard({ exercise, done, canComplete, onToggle, busy }) {
  return (
    <article className={clsx('rounded-2xl border bg-surface p-5 shadow-sm transition-colors', done ? 'border-brand-500 bg-brand-400/5' : 'border-line')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-fg">{exercise.name}</h3>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {exercise.muscles.map((muscle) => (
              <Badge key={muscle}>{muscle}</Badge>
            ))}
          </div>
        </div>
        {canComplete && (
          <button
            type="button"
            onClick={onToggle}
            disabled={busy}
            aria-pressed={done}
            aria-label={done ? `Mark ${exercise.name} as not done` : `Mark ${exercise.name} as done`}
            className={clsx(
              'flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
              done ? 'border-brand-500 bg-brand-500 text-white' : 'border-line-strong text-transparent hover:border-brand-500',
            )}
          >
            <Check className="size-5" strokeWidth={3} aria-hidden="true" />
          </button>
        )}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-soft">
        <span>
          <span className="font-semibold text-fg">{exercise.sets}</span> sets × <span className="font-semibold text-fg">{exercise.reps}</span>
        </span>
        <span className="flex items-center gap-1 text-muted">
          <Timer className="size-4" aria-hidden="true" /> {exercise.restSeconds}s rest
        </span>
      </p>
      {exercise.instructions && <p className="mt-2 text-sm leading-relaxed text-fg-soft">{exercise.instructions}</p>}
    </article>
  );
}

function PlanView({ plan }) {
  const queryClient = useQueryClient();
  const today = WEEKDAYS[new Date().getDay()];
  const [day, setDay] = useState(today);
  const [busy, setBusy] = useState(false);
  const session = plan.schedule.find((d) => d.day === day);
  const doneToday = new Set(plan.completions.filter((c) => c.date === todayKey()).map((c) => c.exerciseId));

  const toggle = async (exerciseId) => {
    setBusy(true);
    try {
      await aiService.toggleExercise(plan._id, exerciseId);
      await queryClient.invalidateQueries({ queryKey: ['ai', 'workout'] });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {plan.summary && <p className="max-w-3xl text-sm leading-relaxed text-fg-soft">{plan.summary}</p>}
      <FilterTabs
        value={day}
        onChange={setDay}
        tabs={plan.schedule.map((d) => ({ value: d.day, label: `${d.day.slice(0, 3)}${d.isRest ? ' · rest' : ''}` }))}
      />
      {session?.isRest ? (
        <Card>
          <EmptyState icon={Dumbbell} title="Rest & recovery" description="Light walking, stretching and good sleep help your muscles grow back stronger." />
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-fg">{session?.focus}</h2>
            {day === today && (
              <p className="text-sm text-muted">
                {session.exercises.filter((e) => doneToday.has(e._id)).length} of {session.exercises.length} done today
              </p>
            )}
          </div>
          <div className="stagger grid gap-4 md:grid-cols-2">
            {session?.exercises.map((exercise) => (
              <ExerciseCard
                key={exercise._id}
                exercise={exercise}
                done={doneToday.has(exercise._id)}
                canComplete={day === today}
                busy={busy}
                onToggle={() => toggle(exercise._id)}
              />
            ))}
          </div>
        </>
      )}
      {plan.tips.length > 0 && (
        <Card title="Coach tips">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-fg-soft">
            {plan.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function WorkoutHistory() {
  const history = useQuery({ queryKey: ['ai', 'workout', 'history'], queryFn: aiService.workoutHistory });
  if (!history.data?.length) return null;
  return (
    <Card title="Workout history" actions={<History className="size-4 text-ink-400" aria-hidden="true" />}>
      <ul className="divide-y divide-line">
        {history.data.slice(0, 14).map((row) => (
          <li key={row.date} className="flex flex-wrap items-baseline justify-between gap-2 py-3 first:pt-0 last:pb-0">
            <span className="font-medium text-fg">{formatDate(row.date)}</span>
            <span className="text-sm text-fg-soft">
              {row.exercises.length} exercise{row.exercises.length === 1 ? '' : 's'}: {row.exercises.join(', ')}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function WorkoutPlanner() {
  const { data: status } = useAIStatus();
  const [dialogOpen, setDialogOpen] = useState(false);
  const active = useQuery({ queryKey: ['ai', 'workout', 'active'], queryFn: () => aiService.workoutPlan() });
  const generate = useApiMutation(aiService.generateWorkoutPlan, {
    invalidate: [['ai']],
    successMessage: 'Your new workout plan is ready!',
    onSuccess: () => setDialogOpen(false),
  });

  if (active.isLoading) return <PageLoader />;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{active.data ? `${active.data.title} · created ${formatDate(active.data.createdAt)}` : 'No workout plan yet.'}</p>
        <Button icon={active.data ? RefreshCw : Dumbbell} onClick={() => setDialogOpen(true)} disabled={!status?.hasProfile}>
          {active.data ? 'Regenerate plan' : 'Create my workout plan'}
        </Button>
      </div>

      {!status?.hasProfile && (
        <Alert tone="warning" icon={UserRoundCog} title="Fitness profile needed" className="mb-6" action={<Button to="/account/coach/profile" size="sm" variant="dark">Complete profile</Button>}>
          Your plan is built from your goal, experience, training days, equipment and limitations.
        </Alert>
      )}

      {active.data ? (
        <PlanView plan={active.data} />
      ) : (
        <Card>
          <EmptyState icon={Dumbbell} title="Get a personalised weekly workout plan" description="Exercises, sets, reps and rest matched to your level and equipment." />
        </Card>
      )}

      <div className="mt-8 space-y-4">
        <WorkoutHistory />
        <AIDisclaimer>Stop any exercise that causes pain and consult a professional about injuries.</AIDisclaimer>
      </div>

      <GeneratePlanDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Create a workout plan"
        placeholder="e.g. 45-minute sessions, focus on legs, no running"
        steps={STEPS}
        isGenerating={generate.isPending}
        onGenerate={(notes) => generate.mutate(notes)}
      />
    </>
  );
}

export default function WorkoutPlanPage() {
  return (
    <>
      <PageHeader title="Workout planner" description="Your weekly training schedule — tick off exercises as you go." />
      <MemberGate title="AI workout planner" description="Members get weekly workout plans matched to their goal, level, equipment and recovery needs.">
        <WorkoutPlanner />
      </MemberGate>
    </>
  );
}
