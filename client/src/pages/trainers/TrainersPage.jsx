import { useQuery } from '@tanstack/react-query';
import { Search, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { MembershipBanner } from '../../components/plans/MembershipBanner';
import { TrainerCard } from '../../components/trainers/TrainerCard';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/FormField';
import { PageHero } from '../../components/ui/PageHeader';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { AVAILABILITY_OPTIONS } from '../../lib/constants';
import { gymService } from '../../services/gym.service';
import { trainerService } from '../../services/trainer.service';

const SORT_OPTIONS = [
  { value: 'rating', label: 'Top rated' },
  { value: 'experience', label: 'Most experienced' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
];

export default function TrainersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);

  const gym = searchParams.get('gym') ?? '';
  const availability = searchParams.get('availability') ?? '';
  const sort = searchParams.get('sort') ?? 'rating';

  const filters = {
    search: debouncedSearch || undefined,
    gym: gym || undefined,
    availability: availability || undefined,
    sort,
  };
  const trainers = useQuery({ queryKey: ['trainers', filters], queryFn: () => trainerService.list(filters) });
  const gyms = useQuery({ queryKey: ['gyms', {}], queryFn: () => gymService.list() });

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearch('');
    setSearchParams({}, { replace: true });
  };

  return (
    <>
      <PageHero
        eyebrow="Personal trainers"
        title="Find your coach"
        description="Certified trainers for strength, yoga, HIIT, martial arts and more — online or in person."
      >
        <div className="mt-8 max-w-xl">
          <Input
            aria-label="Search trainers"
            placeholder="Search by name or specialty, e.g. yoga"
            icon={Search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <MembershipBanner
          activeText="You can book sessions with any trainer below."
          inactiveText="Members can book sessions with any trainer on FitHub."
        />

        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            label="Gym"
            value={gym}
            onChange={(event) => setParam('gym', event.target.value)}
            placeholder="All gyms"
            options={(gyms.data ?? []).map((g) => ({ value: g._id, label: `${g.name} · ${g.city}` }))}
          />
          <Select
            label="Session type"
            value={availability}
            onChange={(event) => setParam('availability', event.target.value)}
            placeholder="Any"
            options={[
              { value: 'online', label: 'Offers online sessions' },
              { value: 'in-person', label: 'Offers in-person sessions' },
              { value: 'both', label: AVAILABILITY_OPTIONS[0].label },
            ]}
          />
          <Select label="Sort by" value={sort} onChange={(event) => setParam('sort', event.target.value)} options={SORT_OPTIONS} />
        </div>

        {trainers.isLoading ? (
          <PageLoader />
        ) : trainers.isError ? (
          <ErrorState error={trainers.error} onRetry={trainers.refetch} />
        ) : trainers.data.length === 0 ? (
          <EmptyState
            icon={UserRound}
            title="No trainers match these filters"
            description="Try removing a filter or searching for something else."
            action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <div className="stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trainers.data.map((trainer) => (
              <TrainerCard key={trainer._id} trainer={trainer} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
