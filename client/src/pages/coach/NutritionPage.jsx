import { useQuery } from '@tanstack/react-query';
import { Camera, ChevronLeft, ChevronRight, Droplets, Minus, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AddFoodDialog } from '../../components/ai/AddFoodDialog';
import { FoodScanDialog } from '../../components/ai/FoodScanDialog';
import { AIDisclaimer, MacroMeter } from '../../components/ai/MacroMeter';
import { MemberGate } from '../../components/ai/MemberGate';
import { MEAL_OPTIONS } from '../../components/ai/options';
import { Badge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate, toDateTimeLocal } from '../../lib/format';
import { aiService } from '../../services/ai.service';

const dayKey = (date) => toDateTimeLocal(date).slice(0, 10);
const shiftDay = (key, days) => {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
};

function DayPicker({ date, onChange }) {
  const today = dayKey(new Date());
  return (
    <div className="flex items-center gap-2">
      <IconButton icon={ChevronLeft} size="sm" variant="secondary" label="Previous day" onClick={() => onChange(shiftDay(date, -1))} />
      <span className="min-w-36 text-center text-sm font-semibold text-fg">{date === today ? 'Today' : formatDate(date)}</span>
      <IconButton icon={ChevronRight} size="sm" variant="secondary" label="Next day" disabled={date >= today} onClick={() => onChange(shiftDay(date, 1))} />
    </div>
  );
}

function WaterCard({ water, isToday }) {
  const add = useApiMutation(aiService.addWater, { invalidate: [['ai', 'tracker']] });
  const glasses = Math.round(water.ml / 250);
  return (
    <Card title="Water" description={`Goal ${(water.targetMl / 1000).toFixed(1)} L`}>
      <div className="flex items-center gap-4">
        <span className="flex size-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-300">
          <Droplets className="size-6" aria-hidden="true" />
        </span>
        <div className="flex-1">
          <p className="text-2xl font-semibold text-fg">{(water.ml / 1000).toFixed(2)} L</p>
          <p className="text-xs text-muted">{glasses} glass{glasses === 1 ? '' : 'es'} of 250 ml</p>
        </div>
        {isToday && (
          <div className="flex gap-2">
            <IconButton icon={Minus} variant="secondary" label="Remove a glass" disabled={water.ml <= 0 || add.isPending} onClick={() => add.mutate(-250)} />
            <IconButton icon={Plus} variant="dark" label="Add a glass" disabled={add.isPending} onClick={() => add.mutate(250)} />
          </div>
        )}
      </div>
      <MacroMeter label="Progress" consumed={water.ml} target={water.targetMl} unit="ml" className="mt-4" />
    </Card>
  );
}

function MealSection({ meal, logs }) {
  const remove = useApiMutation(aiService.deleteFoodLog, { invalidate: [['ai', 'tracker']], successMessage: 'Food removed' });
  const total = logs.reduce((sum, log) => sum + log.calories, 0);
  return (
    <div>
      <div className="flex items-baseline justify-between border-b border-line pb-2">
        <h3 className="font-semibold text-fg">{meal.label}</h3>
        <span className="text-sm text-muted tabular-nums">{Math.round(total)} kcal</span>
      </div>
      {logs.length === 0 ? (
        <p className="py-3 text-sm text-ink-400">Nothing logged</p>
      ) : (
        <ul className="divide-y divide-line">
          {logs.map((log) => (
            <li key={log._id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate text-sm font-medium text-fg">
                  {log.name}
                  {log.isEstimate && <Badge tone="warning">estimate</Badge>}
                </p>
                <p className="text-xs text-muted tabular-nums">
                  {log.grams} g · P {log.protein} · C {log.carbs} · F {log.fat}
                </p>
              </div>
              <span className="text-sm font-semibold text-fg tabular-nums">{log.calories}</span>
              <IconButton icon={Trash2} size="sm" variant="danger-ghost" label={`Remove ${log.name}`} onClick={() => remove.mutate(log._id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Tracker() {
  const [date, setDate] = useState(() => dayKey(new Date()));
  const [dialog, setDialog] = useState(null); // 'scan' | 'add'
  const { data, isLoading, isPlaceholderData } = useQuery({
    queryKey: ['ai', 'tracker', date],
    queryFn: () => aiService.tracker(date),
    placeholderData: (previous) => previous,
  });

  if (isLoading) return <PageLoader />;
  const { targets, consumed, remaining, logs, water } = data;
  const isToday = date === dayKey(new Date());
  const hour = new Date().getHours();
  const defaultMeal = hour < 11 ? 'breakfast' : hour < 16 ? 'lunch' : hour < 21 ? 'dinner' : 'snack';

  return (
    <div className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <DayPicker date={date} onChange={setDate} />
        <div className="flex gap-2">
          <Button variant="secondary" icon={Plus} onClick={() => setDialog('add')}>
            Add food
          </Button>
          <Button icon={Camera} onClick={() => setDialog('scan')}>
            Scan meal
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card title="Calories & macros">
          <div className="grid gap-6 sm:grid-cols-[180px_1fr]">
            <div className="rounded-2xl bg-ink-950 p-5 text-white">
              <p className="text-sm text-ink-400">{remaining == null ? 'Eaten' : remaining >= 0 ? 'Remaining' : 'Over by'}</p>
              <p className="mt-1 text-4xl font-semibold text-brand-400 tabular-nums">
                {(remaining == null ? consumed.calories : Math.abs(remaining)).toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-ink-400">kcal{targets ? ` · target ${targets.calories.toLocaleString()}` : ''}</p>
            </div>
            <div className="space-y-4">
              <MacroMeter label="Calories" consumed={consumed.calories} target={targets?.calories} unit="kcal" />
              <MacroMeter label="Protein" consumed={consumed.protein} target={targets?.protein} />
              <MacroMeter label="Carbs" consumed={consumed.carbs} target={targets?.carbs} />
              <MacroMeter label="Fat" consumed={consumed.fat} target={targets?.fat} />
            </div>
          </div>
          {!targets && <p className="mt-4 text-sm text-muted">Complete your fitness profile to see personal targets.</p>}
        </Card>
        <WaterCard water={water} isToday={isToday} />
      </div>

      <Card title="Food diary" className="mt-6">
        <div className="grid gap-6 md:grid-cols-2">
          {MEAL_OPTIONS.map((meal) => (
            <MealSection key={meal.value} meal={meal} logs={logs.filter((log) => log.mealType === meal.value)} />
          ))}
        </div>
      </Card>

      <div className="mt-4">
        <AIDisclaimer>Values marked “estimate” come from photo analysis and may differ from the real meal.</AIDisclaimer>
      </div>

      <FoodScanDialog open={dialog === 'scan'} onClose={() => setDialog(null)} date={date} defaultMeal={defaultMeal} />
      <AddFoodDialog open={dialog === 'add'} onClose={() => setDialog(null)} date={date} defaultMeal={defaultMeal} />
    </div>
  );
}

export default function NutritionPage() {
  return (
    <>
      <PageHeader title="Nutrition tracker" description="Log meals by photo or search, and track calories, macros and water." />
      <MemberGate title="Food scanner & calorie tracker" description="Members can photograph meals for instant calorie estimates and track daily macros and water.">
        <Tracker />
      </MemberGate>
    </>
  );
}
