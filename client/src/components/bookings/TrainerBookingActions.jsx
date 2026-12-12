import { Check, CheckCheck, X } from 'lucide-react';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { bookingService } from '../../services/booking.service';
import { Button } from '../ui/Button';

const MESSAGES = {
  confirmed: 'Session confirmed',
  declined: 'Request declined',
  completed: 'Session marked as completed',
  cancelled: 'Session cancelled',
};

/** The buttons a trainer sees for a booking, based on its status and time. */
export function TrainerBookingActions({ booking }) {
  const confirm = useConfirm();
  const update = useApiMutation((status) => bookingService.updateStatus(booking._id, status), {
    invalidate: [['bookings']],
    successMessage: (_data, status) => MESSAGES[status],
  });

  const ask = async (status, title, message) => {
    if (await confirm({ title, message, confirmLabel: 'Yes, continue', tone: 'danger' })) update.mutate(status);
  };

  const started = new Date(booking.sessionDate) <= Date.now();
  const busy = update.isPending;

  if (booking.status === 'pending') {
    return (
      <>
        <Button variant="danger-ghost" size="sm" icon={X} disabled={busy} onClick={() => ask('declined', 'Decline this request?', 'The member will see that you declined.')}>
          Decline
        </Button>
        <Button size="sm" icon={Check} loading={busy} onClick={() => update.mutate('confirmed')}>
          Confirm
        </Button>
      </>
    );
  }

  if (booking.status === 'confirmed') {
    return (
      <>
        <Button variant="danger-ghost" size="sm" disabled={busy} onClick={() => ask('cancelled', 'Cancel this session?', 'The member will see the session as cancelled.')}>
          Cancel
        </Button>
        {started && (
          <Button size="sm" variant="dark" icon={CheckCheck} loading={busy} onClick={() => update.mutate('completed')}>
            Mark completed
          </Button>
        )}
      </>
    );
  }

  return null;
}
