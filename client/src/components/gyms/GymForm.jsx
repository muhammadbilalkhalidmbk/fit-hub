import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { gymService } from '../../services/gym.service';
import { Button } from '../ui/Button';
import { Input, Textarea, Toggle } from '../ui/FormField';
import { ImageUpload } from '../ui/ImageUpload';

/** Admin form to create a gym, or edit `gym` when given. */
export function GymForm({ gym, onSaved, onCancel }) {
  const isEdit = Boolean(gym);
  const form = useForm({
    name: gym?.name ?? '',
    city: gym?.city ?? '',
    address: gym?.address ?? '',
    description: gym?.description ?? '',
    phone: gym?.phone ?? '',
    email: gym?.email ?? '',
    openingHours: gym?.openingHours ?? '',
    facilities: gym?.facilities?.join(', ') ?? '',
    isActive: gym?.isActive ?? true,
    image: null,
  });

  const save = useApiMutation((values) => (isEdit ? gymService.update(gym._id, values) : gymService.create(values)), {
    form,
    invalidate: [['gyms']],
    successMessage: isEdit ? 'Gym updated' : 'Gym added',
    onSuccess: onSaved,
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(form.values);
      }}
      className="space-y-4"
    >
      <ImageUpload label="Cover photo" currentUrl={gym?.image} onChange={(file) => form.setValue('image', file)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Gym name" required {...form.register('name')} />
        <Input label="City" required placeholder="e.g. Lahore" {...form.register('city')} />
      </div>
      <Input label="Address" required {...form.register('address')} />
      <Textarea label="Description" required rows={3} {...form.register('description')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Phone" type="tel" {...form.register('phone')} />
        <Input label="Email" type="email" {...form.register('email')} />
      </div>
      <Input label="Opening hours" placeholder="e.g. 6:00 AM – 11:00 PM" {...form.register('openingHours')} />
      <Input label="Facilities" hint="Separate with commas, e.g. Sauna, Pool, Free Weights" {...form.register('facilities')} />
      <Toggle
        label="Listed publicly"
        description="Inactive gyms are hidden from members."
        checked={form.values.isActive}
        onChange={(value) => form.setValue('isActive', value)}
      />
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="dark" loading={save.isPending}>
          {isEdit ? 'Save changes' : 'Add gym'}
        </Button>
      </div>
    </form>
  );
}
