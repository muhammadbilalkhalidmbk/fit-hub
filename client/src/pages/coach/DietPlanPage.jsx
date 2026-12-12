import { useQuery } from '@tanstack/react-query';
import { History, RefreshCw, Salad, Trash2, UserRoundCog } from 'lucide-react';
import { useState } from 'react';
import { GeneratePlanDialog } from '../../components/ai/GeneratePlanDialog';
import { AIDisclaimer } from '../../components/ai/MacroMeter';
import { MemberGate } from '../../components/ai/MemberGate';
import { StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert, EmptyState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { PageHeader } from '../../components/ui/PageHeader';
import { useConfirm } from '../../context/ConfirmContext';
import { useAIStatus } from '../../hooks/useAIStatus';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate } from '../../lib/format';
import { aiService } from '../../services/ai.service';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const STEPS = ['Reading your profile and targets…', 'Balancing calories and macros…', 'Avoiding your allergens…', 'Picking local, affordable meals…', 'Adding alternatives…'];

function Totals({ meals }) {
  const sum = (key) => meals.reduce((total, meal) => total + meal[key], 0);
  return (
    <p className="text-sm text-muted">
      Day total: <span className="font-semibold text-fg">{sum('calories').toLocaleString()} kcal</span> · P {sum('protein')} g · C {sum('carbs')} g · F {sum('fat')} g
    </p>
  );
}

function PlanView({ plan }) {
  const [day, setDay] = useState(() => WEEKDAYS[new Date().getDay()]);
  const meals = plan.days.find((d) => d.day === day)?.meals ?? [];

  return (
    <div className="space-y-6">
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Calories', `${plan.targets.calories.toLocaleString()} kcal`],
          ['Protein', `${plan.targets.protein} g`],
          ['Carbs', `${plan.targets.carbs} g`],
          ['Fat', `${plan.targets.fat} g`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line bg-surface p-4 shadow-sm">
            <p className="text-sm text-muted">Daily {label.toLowerCase()}</p>
            <p className="mt-1 text-2xl font-semibold text-fg">{value}</p>
          </div>
        ))}
      </div>

      <FilterTabs value={day} onChange={setDay} tabs={plan.days.map((d) => ({ value: d.day, label: d.day.slice(0, 3) }))} />
      <Totals meals={meals} />

      <div className="stagger grid gap-4 md:grid-cols-2">
        {meals.map((meal, index) => (
          <article key={index} className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-brand-400 uppercase">{meal.type}</p>
                <h3 className="mt-0.5 font-semibold text-fg">{meal.name}</h3>
              </div>
              <span className="shrink-0 rounded-full bg-brand-400/15 px-2.5 py-1 text-xs font-semibold text-brand-300">{meal.calories} kcal</span>
            </div>
            {meal.description && <p className="mt-2 text-sm leading-relaxed text-fg-soft">{meal.description}</p>}
            <p className="mt-3 text-xs text-muted tabular-nums">
              Protein {meal.protein} g · Carbs {meal.carbs} g · Fat {meal.fat} g
            </p>
            {meal.alternatives.length > 0 && (
              <div className="mt-3 border-t border-line pt-3">
                <p className="text-xs font-medium text-muted">Swap for</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-fg-soft">
                  {meal.alternatives.map((alt) => (
                    <li key={alt}>{alt}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        ))}
      </div>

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

function PlanHistory({ plans }) {
  const confirm = useConfirm();
  const activate = useApiMutation((id) => aiService.updateDietPlan(id, { isActive: true }), { invalidate: [['ai']], successMessage: 'Plan activated' });
  const remove = useApiMutation(aiService.deleteDietPlan, { invalidate: [['ai']], successMessage: 'Plan deleted' });

  if (plans.length < 2) return null;
  return (
    <Card title="Previous plans" actions={<History className="size-4 text-ink-400" aria-hidden="true" />}>
      <ul className="divide-y divide-line">
        {plans.map((plan) => (
          <li key={plan._id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div>
              <p className="font-medium text-fg">{plan.title}</p>
              <p className="text-xs text-muted">
                {formatDate(plan.createdAt)} · {plan.targets.calories} kcal
              </p>
            </div>
            <div className="flex items-center gap-2">
              {plan.isActive ? (
                <StatusBadge status="active" />
              ) : (
                <Button size="sm" variant="secondary" onClick={() => activate.mutate(plan._id)}>
                  Use this plan
                </Button>
              )}
              <IconButton
                icon={Trash2}
                size="sm"
                variant="danger-ghost"
                label={`Delete ${plan.title}`}
                onClick={async () => {
                  if (await confirm({ title: 'Delete this plan?', confirmLabel: 'Delete', tone: 'danger' })) remove.mutate(plan._id);
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function DietPlanner() {
  const { data: status } = useAIStatus();
  const [dialogOpen, setDialogOpen] = useState(false);
  const active = useQuery({ queryKey: ['ai', 'diet', 'active'], queryFn: () => aiService.dietPlan() });
  const plans = useQuery({ queryKey: ['ai', 'diet', 'list'], queryFn: aiService.dietPlans });
  const generate = useApiMutation(aiService.generateDietPlan, {
    invalidate: [['ai']],
    successMessage: 'Your new meal plan is ready!',
    onSuccess: () => setDialogOpen(false),
  });

  if (active.isLoading) return <PageLoader />;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{active.data ? `${active.data.title} · created ${formatDate(active.data.createdAt)}` : 'No meal plan yet.'}</p>
        <Button icon={active.data ? RefreshCw : Salad} onClick={() => setDialogOpen(true)} disabled={!status?.hasProfile}>
          {active.data ? 'Regenerate plan' : 'Create my meal plan'}
        </Button>
      </div>

      {!status?.hasProfile && (
        <Alert tone="warning" icon={UserRoundCog} title="Fitness profile needed" className="mb-6" action={<Button to="/account/coach/profile" size="sm" variant="dark">Complete profile</Button>}>
          Your meal plan is built from your goal, body details, preferences and allergies.
        </Alert>
      )}

      {active.data ? (
        <PlanView plan={active.data} />
      ) : (
        <Card>
          <EmptyState icon={Salad} title="Get a personalised 7-day meal plan" description="Calories and macros matched to your goal, with local meals and swaps." />
        </Card>
      )}

      <div className="mt-8 space-y-4">
        <PlanHistory plans={plans.data ?? []} />
        <AIDisclaimer>Meal calories and macros are AI estimates. Daily targets are calculated from your profile.</AIDisclaimer>
      </div>

      <GeneratePlanDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title="Create a meal plan"
        placeholder="e.g. I love daal, no fish, quick breakfasts, budget-friendly"
        steps={STEPS}
        isGenerating={generate.isPending}
        onGenerate={(notes) => generate.mutate(notes)}
      />
    </>
  );
}

export default function DietPlanPage() {
  return (
    <>
      <PageHeader title="Diet planner" description="Personalised weekly meal plans with calorie and macro targets." />
      <MemberGate title="AI diet planner" description="Members get personalised weekly meal plans that respect their goals, preferences and allergies.">
        <DietPlanner />
      </MemberGate>
    </>
  );
}
