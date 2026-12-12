import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { planService } from '../../services/plan.service';
import { Button } from '../ui/Button';
import { Input, Textarea, Toggle } from '../ui/FormField';

/** Admin form to create or edit a membership plan. */
export function PlanForm({ plan, onSaved, onCancel }) {
  const isEdit = Boolean(plan);
  const form = useForm({
    name: plan?.name ?? '',
    durationMonths: plan?.durationMonths ?? '',
    price: plan?.price ?? '',
    description: plan?.description ?? '',
    features: plan?.features?.join('\n') ?? '',
    isPopular: plan?.isPopular ?? false,
    isActive: plan?.isActive ?? true,
  });

  const save = useApiMutation((values) => (isEdit ? planService.update(plan._id, values) : planService.create(values)), {
    form,
    invalidate: [['plans']],
    successMessage: isEdit ? 'Plan updated' : 'Plan created',
    onSuccess: onSaved,
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    save.mutate({
      ...form.values,
      features: form.values.features.split('\n').map((line) => line.trim()).filter(Boolean),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input label="Plan name" required placeholder="e.g. Quarterly" {...form.register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Duration (months)" type="number" min="1" max="36" required {...form.register('durationMonths')} />
        <Input label="Price (PKR)" type="number" min="0" required {...form.register('price')} />
      </div>
      <Input label="Short description" {...form.register('description')} />
      <Textarea label="Features" rows={4} hint="One feature per line" {...form.register('features')} />
      <Toggle
        label="Highlight as most popular"
        checked={form.values.isPopular}
        onChange={(value) => form.setValue('isPopular', value)}
      />
      <Toggle
        label="Available for purchase"
        checked={form.values.isActive}
        onChange={(value) => form.setValue('isActive', value)}
      />
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="dark" loading={save.isPending}>
          {isEdit ? 'Save changes' : 'Create plan'}
        </Button>
      </div>
    </form>
  );
}
