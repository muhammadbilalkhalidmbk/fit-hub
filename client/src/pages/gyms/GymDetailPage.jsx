import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, Check, Clock, Mail, MapPin, Phone, UserRound } from 'lucide-react';
import { useParams } from 'react-router';
import { MembershipBanner } from '../../components/plans/MembershipBanner';
import { TrainerCard } from '../../components/trainers/TrainerCard';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Media } from '../../components/ui/Media';
import { gymService } from '../../services/gym.service';

export default function GymDetailPage() {
  const { id } = useParams();
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['gyms', id], queryFn: () => gymService.get(id) });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} className="min-h-[50vh]" />;

  const { gym, trainers } = data;
  const contact = [
    { icon: MapPin, label: 'Address', value: `${gym.address}, ${gym.city}` },
    { icon: Clock, label: 'Opening hours', value: gym.openingHours },
    { icon: Phone, label: 'Phone', value: gym.phone, href: `tel:${gym.phone}` },
    { icon: Mail, label: 'Email', value: gym.email, href: `mailto:${gym.email}` },
  ].filter((item) => item.value);

  return (
    <>
      <section className="relative isolate -mt-nav bg-ink-950 pt-nav text-white">
        <Media src={gym.image} alt="" icon={Building2} className="absolute inset-0 -z-10 size-full opacity-40" iconClassName="hidden" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-ink-950/70 to-ink-950/20" aria-hidden="true" />
        <div className="mx-auto max-w-7xl px-4 pt-10 pb-14 sm:px-6 lg:px-8">
          <Button to="/gyms" variant="ghost-dark" size="sm" icon={ArrowLeft} className="-ml-3">
            All gyms
          </Button>
          <p className="mt-16 text-sm font-semibold tracking-[0.2em] text-brand-400 uppercase">{gym.city}</p>
          <h1 className="mt-2 font-display text-5xl font-bold uppercase sm:text-6xl">{gym.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-ink-300">{gym.description}</p>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-8 lg:col-span-2">
          <MembershipBanner
            activeText="Your membership includes unlimited access to this gym."
            inactiveText={`Get unlimited access to ${gym.name} and every other partner gym.`}
          />

          {gym.facilities.length > 0 && (
            <Card title="Facilities">
              <ul className="grid gap-3 sm:grid-cols-2">
                {gym.facilities.map((facility) => (
                  <li key={facility} className="flex items-center gap-3 text-fg-soft">
                    <span className="flex size-6 items-center justify-center rounded-full bg-brand-400/15 text-brand-300">
                      <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                    </span>
                    {facility}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <div>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-xl font-semibold text-fg">Trainers at {gym.name}</h2>
              {trainers.length > 0 && (
                <Button to={`/trainers?gym=${gym._id}`} variant="secondary" size="sm">
                  Filter trainers by this gym
                </Button>
              )}
            </div>
            {trainers.length === 0 ? (
              <Card>
                <EmptyState icon={UserRound} title="No trainers here yet" description="Browse all trainers — many also coach online." action={<Button to="/trainers" variant="secondary">Browse trainers</Button>} />
              </Card>
            ) : (
              <div className="stagger grid gap-6 sm:grid-cols-2">
                {trainers.map((trainer) => (
                  <TrainerCard key={trainer._id} trainer={{ ...trainer, gym }} />
                ))}
              </div>
            )}
          </div>
        </div>

        <aside>
          <Card title="Visit" className="lg:sticky lg:top-24">
            <ul className="space-y-4">
              {contact.map(({ icon: Icon, label, value, href }) => (
                <li key={label} className="flex gap-3">
                  <Icon className="mt-0.5 size-5 shrink-0 text-ink-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted">{label}</p>
                    {href ? (
                      <a href={href} className="break-words text-fg hover:text-brand-400">
                        {value}
                      </a>
                    ) : (
                      <p className="text-fg">{value}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </>
  );
}
