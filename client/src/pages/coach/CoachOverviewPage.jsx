import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bot, Camera, ClipboardCheck, Dumbbell, Salad, Sparkles, UserRoundCog } from 'lucide-react';
import { Link } from 'react-router';
import { MacroMeter } from '../../components/ai/MacroMeter';
import { MemberGate } from '../../components/ai/MemberGate';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert, EmptyState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useAIStatus } from '../../hooks/useAIStatus';
import { aiService } from '../../services/ai.service';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ACTIONS = [
  { to: '/account/coach/nutrition', icon: Camera, label: 'Scan a meal' },
  { to: '/account/coach/chat', icon: Bot, label: 'Ask the coach' },
  { to: '/account/coach/workouts', icon: Dumbbell, label: "Today's workout" },
  { to: '/account/coach/checkins', icon: ClipboardCheck, label: 'Daily check-in' },
];

function TodayNutrition({ tracker }) {
  const { targets, consumed, remaining, water } = tracker;
  return (
    <Card title="Today" actions={<Button to="/account/coach/nutrition" variant="ghost" size="sm" iconRight={ArrowRight}>Open tracker</Button>}>
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <div className="rounded-2xl bg-ink-950 p-5 text-white">
          <p className="text-sm text-ink-400">{remaining >= 0 ? 'Calories left' : 'Over target'}</p>
          <p className="mt-1 text-4xl font-semibold text-brand-400">{targets ? Math.abs(remaining).toLocaleString() : '—'}</p>
          <p className="mt-1 text-xs text-ink-400">
            {consumed.calories.toLocaleString()} eaten{targets ? ` of ${targets.calories.toLocaleString()} kcal` : ''}
          </p>
        </div>
        <div className="space-y-4">
          <MacroMeter label="Protein" consumed={consumed.protein} target={targets?.protein} />
          <MacroMeter label="Carbs" consumed={consumed.carbs} target={targets?.carbs} />
          <MacroMeter label="Fat" consumed={consumed.fat} target={targets?.fat} />
          <MacroMeter label="Water" consumed={water.ml} target={water.targetMl} unit="ml" />
        </div>
      </div>
    </Card>
  );
}

function TodayPlans({ workout, diet }) {
  const today = WEEKDAYS[new Date().getDay()];
  const session = workout?.schedule.find((d) => d.day === today);
  const meals = diet?.days.find((d) => d.day === today)?.meals ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={`Workout · ${today}`} actions={<Button to="/account/coach/workouts" variant="ghost" size="sm" iconRight={ArrowRight}>Plan</Button>}>
        {!workout ? (
          <EmptyState icon={Dumbbell} title="No workout plan yet" action={<Button to="/account/coach/workouts" size="sm">Create one</Button>} className="py-6" />
        ) : session?.isRest ? (
          <p className="text-sm text-fg-soft">Rest & recovery day — light walking and stretching are great.</p>
        ) : (
          <>
            <p className="font-semibold text-fg">{session?.focus}</p>
            <ul className="mt-3 space-y-1.5 text-sm text-fg-soft">
              {session?.exercises.map((exercise) => (
                <li key={exercise._id} className="flex justify-between gap-3">
                  <span>{exercise.name}</span>
                  <span className="text-muted tabular-nums">
                    {exercise.sets} × {exercise.reps}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <Card title={`Meals · ${today}`} actions={<Button to="/account/coach/diet" variant="ghost" size="sm" iconRight={ArrowRight}>Plan</Button>}>
        {!diet ? (
          <EmptyState icon={Salad} title="No diet plan yet" action={<Button to="/account/coach/diet" size="sm">Create one</Button>} className="py-6" />
        ) : (
          <ul className="space-y-2 text-sm">
            {meals.map((meal, index) => (
              <li key={index} className="flex justify-between gap-3">
                <span>
                  <span className="text-xs font-semibold text-muted uppercase">{meal.type}</span>
                  <span className="block text-fg-soft">{meal.name}</span>
                </span>
                <span className="shrink-0 text-muted tabular-nums">{meal.calories} kcal</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function Overview() {
  const { user } = useAuth();
  const { data: status } = useAIStatus();
  const tracker = useQuery({ queryKey: ['ai', 'tracker', 'today'], queryFn: () => aiService.tracker() });
  const workout = useQuery({ queryKey: ['ai', 'workout', 'active'], queryFn: () => aiService.workoutPlan() });
  const diet = useQuery({ queryKey: ['ai', 'diet', 'active'], queryFn: () => aiService.dietPlan() });

  if (tracker.isLoading || workout.isLoading || diet.isLoading) return <PageLoader />;

  return (
    <div className="stagger space-y-6">
      {!status?.hasProfile && (
        <Alert tone="warning" icon={UserRoundCog} title="Complete your fitness profile" action={<Button to="/account/coach/profile" size="sm" variant="dark">Set up profile</Button>}>
          Your coach needs your goal, body details and preferences to personalise plans.
        </Alert>
      )}
      {status?.checkinDue && (
        <Alert tone="info" icon={ClipboardCheck} title="Today's check-in is waiting" action={<Button to="/account/coach/checkins" size="sm" variant="dark">Check in</Button>}>
          Tell your coach how today went and get personalised feedback.
        </Alert>
      )}

      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ACTIONS.map(({ to, icon: Icon, label }) => (
          <Link key={to} to={to} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-sm card-hover">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-400/10 text-brand-400">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-fg">{label}</span>
          </Link>
        ))}
      </div>

      {tracker.data && <TodayNutrition tracker={tracker.data} />}
      <TodayPlans workout={workout.data} diet={diet.data} />

      {status?.quota && (
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {user.name.split(' ')[0]}, you've used {status.quota.used} of {status.quota.limit} AI requests today.
        </p>
      )}
    </div>
  );
}

export default function CoachOverviewPage() {
  return (
    <>
      <PageHeader title="AI Coach" description="Your personal nutrition and training assistant." />
      <MemberGate title="Your personal AI coach" description="Members get personalised diet and workout plans, a food scanner, calorie tracking, progress analysis, daily check-ins and weekly reports.">
        <Overview />
      </MemberGate>
    </>
  );
}
