import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarCheck, CheckCheck, Clock, ExternalLink, Inbox, Star, Wallet } from 'lucide-react';
import { BookingCard } from '../../components/bookings/BookingCard';
import { TrainerBookingActions } from '../../components/bookings/TrainerBookingActions';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert, EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import { useAuth } from '../../context/AuthContext';
import { formatPKR } from '../../lib/format';
import { bookingService } from '../../services/booking.service';

export default function TrainerOverviewPage() {
  const { user, profile } = useAuth();
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['bookings', 'trainer'], queryFn: bookingService.forTrainer });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const now = Date.now();
  const requests = data.filter((b) => b.status === 'pending').sort((a, b) => new Date(a.sessionDate) - new Date(b.sessionDate));
  const upcoming = data
    .filter((b) => b.status === 'confirmed' && new Date(b.sessionDate) > now)
    .sort((a, b) => new Date(a.sessionDate) - new Date(b.sessionDate));
  const toComplete = data.filter((b) => b.status === 'confirmed' && new Date(b.sessionDate) <= now);
  const completed = data.filter((b) => b.status === 'completed');
  const earnings = completed.reduce((sum, b) => sum + b.totalCost, 0);

  const renderList = (bookings) =>
    bookings.map((booking) => (
      <BookingCard
        key={booking._id}
        booking={booking}
        person={{ name: booking.customer?.name ?? 'Member' }}
        subtitle={booking.customer?.phone}
        actions={<TrainerBookingActions booking={booking} />}
      />
    ));

  return (
    <>
      <PageHeader
        title={`Welcome, ${user.name.split(' ')[0]}`}
        description="Your sessions and requests at a glance."
        actions={
          profile?.isApproved && (
            <Button to={`/trainers/${profile._id}`} variant="secondary" icon={ExternalLink}>
              View public profile
            </Button>
          )
        }
      />

      {profile && !profile.isApproved && (
        <Alert tone="warning" icon={Clock} title="Your profile is awaiting approval" className="mb-6">
          Members can't find or book you until an admin approves your profile. Make sure your bio and photo are complete.
        </Alert>
      )}

      <StatGrid>
        <StatCard label="New requests" value={requests.length} icon={Inbox} />
        <StatCard label="Upcoming sessions" value={upcoming.length} icon={CalendarCheck} />
        <StatCard label="Earned from completed sessions" value={formatPKR(earnings)} icon={Wallet} hint={`${completed.length} sessions completed`} />
        <StatCard
          label="Rating"
          value={profile?.rating?.count ? `${profile.rating.average.toFixed(1)} / 5` : 'No reviews yet'}
          icon={Star}
          hint={profile?.rating?.count ? `${profile.rating.count} reviews` : undefined}
        />
      </StatGrid>

      <div className="mt-8 space-y-8">
        {toComplete.length > 0 && (
          <Alert tone="info" icon={CheckCheck} title={`${toComplete.length} past session${toComplete.length > 1 ? 's' : ''} to mark as completed`}>
            Completing sessions lets members leave you a review.
          </Alert>
        )}

        <Card title="Requests waiting for you" actions={<Button to="/trainer/bookings" variant="ghost" size="sm" iconRight={ArrowRight}>All bookings</Button>}>
          {requests.length === 0 ? (
            <EmptyState icon={Inbox} title="You're all caught up" description="New booking requests will appear here." className="py-6" />
          ) : (
            <div className="space-y-3">{renderList(requests.slice(0, 5))}</div>
          )}
        </Card>

        <Card title="Upcoming sessions">
          {upcoming.length === 0 ? (
            <EmptyState icon={CalendarCheck} title="No confirmed sessions coming up" className="py-6" />
          ) : (
            <div className="space-y-3">{renderList(upcoming.slice(0, 5))}</div>
          )}
        </Card>
      </div>
    </>
  );
}
