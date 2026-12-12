import { useQuery } from '@tanstack/react-query';
import { CalendarDays, Star } from 'lucide-react';
import { useState } from 'react';
import { BookingCard } from '../../components/bookings/BookingCard';
import { ReviewModal } from '../../components/bookings/ReviewModal';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { PageHeader } from '../../components/ui/PageHeader';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { bookingService } from '../../services/booking.service';

const isUpcoming = (booking) => ['pending', 'confirmed'].includes(booking.status) && new Date(booking.sessionDate) > Date.now();

export default function AccountBookingsPage() {
  const [tab, setTab] = useState('upcoming');
  const [reviewing, setReviewing] = useState(null);
  const confirm = useConfirm();
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['bookings', 'mine'], queryFn: bookingService.mine });

  const cancel = useApiMutation((id) => bookingService.updateStatus(id, 'cancelled'), {
    invalidate: [['bookings']],
    successMessage: 'Session cancelled',
  });

  const handleCancel = async (booking) => {
    const ok = await confirm({
      title: 'Cancel this session?',
      message: `Your session with ${booking.trainer?.user?.name ?? 'the trainer'} will be cancelled and the trainer notified.`,
      confirmLabel: 'Cancel session',
      cancelLabel: 'Keep it',
      tone: 'danger',
    });
    if (ok) cancel.mutate(booking._id);
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const upcoming = data.filter(isUpcoming).sort((a, b) => new Date(a.sessionDate) - new Date(b.sessionDate));
  const past = data.filter((b) => !isUpcoming(b));
  const toReview = past.filter((b) => b.status === 'completed' && !b.isReviewed).length;
  const shown = tab === 'upcoming' ? upcoming : past;

  return (
    <>
      <PageHeader title="My sessions" description="Trainer sessions you've booked." actions={<Button to="/trainers">Book a session</Button>} />

      <FilterTabs
        className="mb-6 w-fit"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'upcoming', label: 'Upcoming', count: upcoming.length },
          { value: 'past', label: toReview ? `Past · ${toReview} to review` : 'Past', count: past.length },
        ]}
      />

      {shown.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={tab === 'upcoming' ? 'No upcoming sessions' : 'No past sessions yet'}
          description="Sessions you book with trainers will show up here."
          action={<Button to="/trainers" variant="secondary">Browse trainers</Button>}
        />
      ) : (
        <div className="stagger space-y-4">
          {shown.map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              person={{ name: booking.trainer?.user?.name ?? 'Former trainer', image: booking.trainer?.image }}
              subtitle={[booking.trainer?.specialization, booking.trainer?.gym?.name].filter(Boolean).join(' · ')}
              actions={
                <>
                  {isUpcoming(booking) && (
                    <Button variant="danger-ghost" size="sm" onClick={() => handleCancel(booking)} disabled={cancel.isPending}>
                      Cancel
                    </Button>
                  )}
                  {booking.status === 'completed' && !booking.isReviewed && (
                    <Button size="sm" icon={Star} onClick={() => setReviewing(booking)}>
                      Leave a review
                    </Button>
                  )}
                  {booking.trainer && (
                    <Button to={`/trainers/${booking.trainer._id}`} variant="secondary" size="sm">
                      Trainer profile
                    </Button>
                  )}
                </>
              }
            />
          ))}
        </div>
      )}

      <ReviewModal booking={reviewing} onClose={() => setReviewing(null)} />
    </>
  );
}
