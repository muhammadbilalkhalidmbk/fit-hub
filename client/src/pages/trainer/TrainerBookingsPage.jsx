import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { BookingCard } from '../../components/bookings/BookingCard';
import { TrainerBookingActions } from '../../components/bookings/TrainerBookingActions';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { PageHeader } from '../../components/ui/PageHeader';
import { bookingService } from '../../services/booking.service';

const byDateAsc = (a, b) => new Date(a.sessionDate) - new Date(b.sessionDate);

export default function TrainerBookingsPage() {
  const [tab, setTab] = useState('requests');
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['bookings', 'trainer'], queryFn: bookingService.forTrainer });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const now = Date.now();
  const groups = {
    requests: data.filter((b) => b.status === 'pending').sort(byDateAsc),
    upcoming: data.filter((b) => b.status === 'confirmed' && new Date(b.sessionDate) > now).sort(byDateAsc),
    history: data.filter((b) => !(b.status === 'pending' || (b.status === 'confirmed' && new Date(b.sessionDate) > now))),
  };

  const tabs = [
    { value: 'requests', label: 'Requests', count: groups.requests.length },
    { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
    { value: 'history', label: 'History', count: groups.history.length },
  ];

  return (
    <>
      <PageHeader title="Bookings" description="Confirm requests, track sessions and mark them completed." />
      <FilterTabs className="mb-6 w-fit" tabs={tabs} value={tab} onChange={setTab} />

      {groups[tab].length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nothing here" description="Bookings will show up in this list." />
      ) : (
        <div className="stagger space-y-4">
          {groups[tab].map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              person={{ name: booking.customer?.name ?? 'Member' }}
              subtitle={[booking.customer?.email, booking.customer?.phone].filter(Boolean).join(' · ')}
              actions={<TrainerBookingActions booking={booking} />}
            />
          ))}
        </div>
      )}
    </>
  );
}
