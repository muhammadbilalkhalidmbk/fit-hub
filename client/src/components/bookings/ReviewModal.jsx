import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { bookingService } from '../../services/booking.service';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/FormField';
import { Modal } from '../ui/Modal';
import { StarInput } from '../ui/Rating';

function ReviewForm({ booking, onDone }) {
  const form = useForm({ rating: 5, comment: '' });
  const review = useApiMutation((values) => bookingService.review(booking._id, values), {
    form,
    invalidate: [['bookings'], ['trainers']],
    successMessage: 'Thanks for your review!',
    onSuccess: onDone,
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        review.mutate(form.values);
      }}
      className="space-y-5"
    >
      <div>
        <p className="mb-2 text-sm font-medium text-fg-soft">Your rating</p>
        <StarInput value={form.values.rating} onChange={(rating) => form.setValue('rating', rating)} />
      </div>
      <Textarea label="Comment (optional)" rows={4} maxLength={500} placeholder="How was your session?" {...form.register('comment')} />
      <Button type="submit" className="w-full" loading={review.isPending}>
        Submit review
      </Button>
    </form>
  );
}

export function ReviewModal({ booking, onClose }) {
  const trainerName = booking?.trainer?.user?.name ?? 'your trainer';
  return (
    <Modal open={Boolean(booking)} onClose={onClose} title={`Review ${trainerName}`} size="sm">
      {booking && <ReviewForm booking={booking} onDone={onClose} />}
    </Modal>
  );
}
