import { Calculator } from 'lucide-react';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { aiService } from '../../services/ai.service';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input, Select } from '../ui/FormField';
import { ACTIVITY_OPTIONS, GOAL_OPTIONS, SEX_OPTIONS } from './options';

function Result({ label, value, hint }) {
  return (
    <div className="rounded-xl bg-surface-2 p-4">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-fg">{value}</p>
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Free BMI / BMR / calorie calculator — maths only, available to everyone. */
export function CalculatorCard() {
  const form = useForm({ sex: 'male', age: '', heightCm: '', weightKg: '', activityLevel: 'moderate', goal: 'maintain' });
  const calculate = useApiMutation(aiService.calculate, { form });
  const result = calculate.data;

  return (
    <Card title="Body & calorie calculator" description="BMI, BMR and daily calorie needs in seconds — free for everyone.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          calculate.mutate(form.values);
        }}
        className="grid gap-4 sm:grid-cols-3"
      >
        <Select label="Sex" options={SEX_OPTIONS} {...form.register('sex')} />
        <Input label="Age" type="number" min="13" max="100" required {...form.register('age')} />
        <Input label="Height (cm)" type="number" min="100" max="250" required {...form.register('heightCm')} />
        <Input label="Weight (kg)" type="number" min="30" max="300" step="0.1" required {...form.register('weightKg')} />
        <Select label="Activity" options={ACTIVITY_OPTIONS} {...form.register('activityLevel')} />
        <Select label="Goal" options={GOAL_OPTIONS} {...form.register('goal')} />
        <Button type="submit" variant="dark" icon={Calculator} loading={calculate.isPending} className="sm:col-span-3">
          Calculate
        </Button>
      </form>

      {result && (
        <div className="mt-6 space-y-4 border-t border-line pt-6" aria-live="polite">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Result label="BMI" value={result.bmi.value} hint={result.bmi.category} />
            <Result label="BMR (at rest)" value={`${result.bmr.toLocaleString()} kcal`} />
            <Result label="Maintenance (TDEE)" value={`${result.tdee.toLocaleString()} kcal`} />
            <Result label="Water" value={`${result.waterLitres} L`} hint="per day" />
          </div>
          <div className="rounded-2xl bg-ink-950 p-5 text-white">
            <p className="text-sm text-ink-400">Recommended daily intake for your goal</p>
            <p className="mt-1 text-3xl font-semibold text-brand-400">{result.calories.toLocaleString()} kcal</p>
            <p className="mt-2 text-sm text-ink-300">
              Protein {result.protein} g · Carbs {result.carbs} g · Fat {result.fat} g
            </p>
          </div>
          <p className="text-xs text-muted">Estimates based on the Mifflin–St Jeor equation. They are a starting point, not medical advice.</p>
        </div>
      )}
    </Card>
  );
}
