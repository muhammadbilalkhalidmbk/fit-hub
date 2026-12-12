import { useQuery } from '@tanstack/react-query';
import { CalendarCheck, Crown, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { formatPKR, toDateTimeLocal } from '../../lib/format';
import { bookingService } from '../../services/booking.service';
import { subscriptionService } from '../../services/subscription.service';
import { Button } from '../ui/Button';
import { EmptyState, PageLoader } from '../ui/Feedback';
import { Input, Select, Textarea } from '../ui/FormField';
import { Modal } from '../ui/Modal';

const DURATIONS = [1, 2, 3, 4];

/** Default slot: tomorrow at 6 PM. */
function defaultSessionTime() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(18, 0, 0, 0);
  return toDateTimeLocal(date);
}

function BookingForm({ trainer, onDone }) {
  const navigate = useNavigate();
  const modes = trainer.availability === 'both' ? ['in-person', 'online'] : [trainer.availability];
  const form = useForm({ sessionDate: defaultSessionTime(), durationHours: '1', mode: modes[0], notes: '' });
  const hours = Number(form.values.durationHours);

  const booking = useApiMutation(bookingService.create, {
    form,
    invalidate: [['bookings']],
    successMessage: 'Session requested! The trainer will confirm it shortly.',
    onSuccess: () => {
      onDone();
      navigate('/account/bookings');
    },
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    booking.mutate({
      trainer: trainer._id,
      sessionDate: new Date(form.values.sessionDate).toISOString(),
      durationHours: hours,
      mode: form.values.mode,
      notes: form.values.notes,
    });
  };

  const minDate = toDateTimeLocal(Date.now() + 60 * 60 * 1000);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        type="datetime-local"
        label="Date & time"
        min={minDate}
        required
        hint="At least 1 hour from now, up to 90 days ahead"
        {...form.register('sessionDate')}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Duration"
          options={DURATIONS.map((h) => ({ value: String(h), label: `${h} hour${h > 1 ? 's' : ''}` }))}
          {...form.register('durationHours')}
        />
        <Select
          label="Session type"
          options={modes.map((mode) => ({ value: mode, label: mode === 'online' ? 'Online (video call)' : 'In person' }))}
          {...form.register('mode')}
        />
      </div>
      <Textarea label="Notes for the trainer" rows={3} placeholder="Goals, injuries, anything they should know…" {...form.register('notes')} />

      <div className="flex items-center justify-between rounded-xl bg-surface-2 px-4 py-3">
        <span className="text-sm text-fg-soft">
          {formatPKR(trainer.hourlyRate)} × {hours} hour{hours > 1 ? 's' : ''}
        </span>
        <span className="text-lg font-semibold text-fg">{formatPKR(trainer.hourlyRate * hours)}</span>
      </div>
      <p className="text-xs text-muted">Pay the trainer directly at the session. You can cancel any time before it starts.</p>

      <Button type="submit" size="lg" className="w-full" icon={CalendarCheck} loading={booking.isPending}>
        Request session
      </Button>
    </form>
  );
}

/** Booking flow: checks login, role and membership before showing the form. */
export function BookingModal({ trainer, open, onClose }) {
  const { user } = useAuth();
  const isCustomer = user?.role === 'customer';
  const membership = useQuery({
    queryKey: ['subscriptions', 'mine'],
    queryFn: subscriptionService.mine,
    enabled: open && isCustomer,
  });

  let content;
  if (!user) {
    content = (
      <EmptyState
        icon={LogIn}
        title="Log in to book a session"
        description="Members with an active plan can book any trainer."
        action={<Button to={`/login?redirect=/trainers/${trainer._id}`}>Log in</Button>}
      />
    );
  } else if (!isCustomer) {
    content = <EmptyState icon={LogIn} title="Member accounts only" description="Trainer sessions can be booked from a member account." />;
  } else if (membership.isLoading) {
    content = <PageLoader className="min-h-48" />;
  } else if (!membership.data?.current) {
    content = (
      <EmptyState
        icon={Crown}
        title="Membership required"
        description="An active FitHub membership lets you book any trainer on the platform."
        action={<Button to="/membership">View membership plans</Button>}
      />
    );
  } else {
    content = <BookingForm trainer={trainer} onDone={onClose} />;
  }

  return (
    <Modal open={open} onClose={onClose} title={`Book ${trainer.user.name}`} description={trainer.specialization}>
      {content}
    </Modal>
  );
}
