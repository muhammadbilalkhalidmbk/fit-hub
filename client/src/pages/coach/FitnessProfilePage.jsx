import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { useNavigate } from 'react-router';
import { ACTIVITY_OPTIONS, EQUIPMENT_OPTIONS, EXPERIENCE_OPTIONS, GOAL_OPTIONS, SEX_OPTIONS } from '../../components/ai/options';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { PageLoader } from '../../components/ui/Feedback';
import { Input, Select, Textarea } from '../../components/ui/FormField';
import { PageHeader } from '../../components/ui/PageHeader';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { aiService } from '../../services/ai.service';

function ProfileForm({ profile, assessment }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const form = useForm({
    sex: profile?.sex ?? 'male',
    age: profile?.age ?? '',
    heightCm: profile?.heightCm ?? '',
    weightKg: profile?.weightKg ?? '',
    targetWeightKg: profile?.targetWeightKg ?? '',
    goal: profile?.goal ?? 'lose_weight',
    activityLevel: profile?.activityLevel ?? 'moderate',
    experience: profile?.experience ?? 'beginner',
    workoutDaysPerWeek: profile?.workoutDaysPerWeek ?? 3,
    equipment: profile?.equipment ?? 'full_gym',
    dietaryPreferences: profile?.dietaryPreferences?.join(', ') ?? '',
    allergies: profile?.allergies?.join(', ') ?? '',
    healthLimitations: profile?.healthLimitations ?? '',
  });

  const save = useApiMutation(aiService.saveProfile, {
    form,
    invalidate: [['ai']],
    successMessage: 'Fitness profile saved',
    onSuccess: (data) => {
      queryClient.setQueryData(['ai', 'profile'], data);
      if (!profile) navigate('/account/coach');
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(form.values);
      }}
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
    >
      <div className="space-y-6">
        <Card title="Body">
          <div className="grid gap-4 sm:grid-cols-3">
            <Select label="Sex" options={SEX_OPTIONS} {...form.register('sex')} />
            <Input label="Age" type="number" required {...form.register('age')} />
            <Input label="Height (cm)" type="number" required {...form.register('heightCm')} />
            <Input label="Current weight (kg)" type="number" step="0.1" required {...form.register('weightKg')} />
            <Input label="Target weight (kg)" type="number" step="0.1" hint="Optional" {...form.register('targetWeightKg')} />
            <Select label="Goal" options={GOAL_OPTIONS} {...form.register('goal')} />
          </div>
        </Card>
        <Card title="Training">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Activity level" options={ACTIVITY_OPTIONS} {...form.register('activityLevel')} />
            <Select label="Experience" options={EXPERIENCE_OPTIONS} {...form.register('experience')} />
            <Input label="Workout days per week" type="number" min="1" max="7" {...form.register('workoutDaysPerWeek')} />
            <Select label="Equipment" options={EQUIPMENT_OPTIONS} {...form.register('equipment')} />
          </div>
        </Card>
        <Card title="Food & health">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Dietary preferences" placeholder="e.g. halal, vegetarian, high protein" hint="Separate with commas" {...form.register('dietaryPreferences')} />
            <Input label="Food allergies" placeholder="e.g. peanuts, lactose" hint="Plans will always avoid these" {...form.register('allergies')} />
            <Textarea
              label="Injuries or health limitations"
              rows={3}
              className="sm:col-span-2"
              placeholder="e.g. knee pain, lower back issues"
              hint="Used to keep workouts safe. This is not a medical assessment."
              {...form.register('healthLimitations')}
            />
          </div>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        {assessment && (
          <div className="rounded-2xl bg-ink-950 p-5 text-white">
            <p className="text-sm text-ink-400">Your daily targets</p>
            <p className="mt-1 text-3xl font-semibold text-brand-400">{assessment.calories.toLocaleString()} kcal</p>
            <p className="mt-2 text-sm text-ink-300">
              Protein {assessment.protein} g · Carbs {assessment.carbs} g · Fat {assessment.fat} g
            </p>
            <p className="mt-3 border-t border-white/10 pt-3 text-xs text-ink-400">
              BMI {assessment.bmi.value} ({assessment.bmi.category}) · BMR {assessment.bmr} kcal · TDEE {assessment.tdee} kcal
            </p>
          </div>
        )}
        <Button type="submit" size="lg" variant="dark" icon={Save} loading={save.isPending} className="w-full">
          Save profile
        </Button>
      </aside>
    </form>
  );
}

export default function FitnessProfilePage() {
  const { data, isLoading } = useQuery({ queryKey: ['ai', 'profile'], queryFn: aiService.profile });
  if (isLoading) return <PageLoader />;

  return (
    <>
      <PageHeader
        title="Fitness profile"
        description="Your coach uses these details to personalise every plan and answer. You only need to enter them once."
      />
      <ProfileForm profile={data?.profile} assessment={data?.assessment} />
    </>
  );
}
