import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Award, Building2, CalendarPlus, MonitorSmartphone, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { BookingModal } from '../../components/trainers/BookingModal';
import { ReviewList } from '../../components/trainers/ReviewList';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Media } from '../../components/ui/Media';
import { RatingStars } from '../../components/ui/Rating';
import { AVAILABILITY_LABEL } from '../../lib/constants';
import { formatPKR, pluralize } from '../../lib/format';
import { trainerService } from '../../services/trainer.service';

export default function TrainerDetailPage() {
  const { id } = useParams();
  const [bookingOpen, setBookingOpen] = useState(false);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['trainers', id],
    queryFn: () => trainerService.get(id),
  });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} className="min-h-[50vh]" />;

  const { trainer, reviews } = data;
  const facts = [
    { icon: Award, label: 'Experience', value: `${trainer.experienceYears} years` },
    { icon: MonitorSmartphone, label: 'Sessions', value: AVAILABILITY_LABEL[trainer.availability] },
    {
      icon: Building2,
      label: 'Home gym',
      value: trainer.gym ? (
        <Link to={`/gyms/${trainer.gym._id}`} className="hover:text-brand-400 hover:underline">
          {trainer.gym.name}, {trainer.gym.city}
        </Link>
      ) : (
        'Independent coach'
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Button to="/trainers" variant="ghost" size="sm" icon={ArrowLeft} className="-ml-3">
        All trainers
      </Button>

      <div className="mt-4 grid gap-8 lg:grid-cols-[360px_1fr]">
        <aside>
          <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm lg:sticky lg:top-24">
            <Media src={trainer.image} alt={trainer.user.name} icon={UserRound} className="aspect-square w-full" iconClassName="size-20" />
            <div className="p-6">
              <h1 className="font-display text-4xl font-bold text-fg uppercase">{trainer.user.name}</h1>
              <p className="font-medium text-fg-soft">{trainer.specialization}</p>
              <RatingStars value={trainer.rating.average} count={trainer.rating.count} size="md" className="mt-3" />
              <div className="mt-6 flex items-end justify-between border-t border-line pt-5">
                <div>
                  <p className="text-2xl font-semibold text-fg">{formatPKR(trainer.hourlyRate)}</p>
                  <p className="text-sm text-muted">per hour</p>
                </div>
                <Button size="lg" icon={CalendarPlus} onClick={() => setBookingOpen(true)}>
                  Book session
                </Button>
              </div>
            </div>
          </div>
        </aside>

        <div className="space-y-6">
          <Card title={`About ${trainer.user.name.split(' ')[0]}`}>
            <p className="leading-relaxed whitespace-pre-line text-fg-soft">{trainer.bio}</p>
            <dl className="mt-6 grid gap-4 border-t border-line pt-6 sm:grid-cols-3">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex gap-3">
                  <Icon className="mt-0.5 size-5 shrink-0 text-ink-400" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-medium text-muted">{label}</dt>
                    <dd className="text-sm font-medium text-fg">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </Card>

          <Card
            title="Member reviews"
            description={
              trainer.rating.count
                ? `${trainer.rating.average.toFixed(1)} average from ${pluralize(trainer.rating.count, 'review')}`
                : undefined
            }
          >
            <ReviewList reviews={reviews} />
          </Card>
        </div>
      </div>

      <BookingModal trainer={trainer} open={bookingOpen} onClose={() => setBookingOpen(false)} />
    </div>
  );
}
