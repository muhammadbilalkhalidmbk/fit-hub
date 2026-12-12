import { useQuery } from '@tanstack/react-query';
import { Building2, Search } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { GymCard } from '../../components/gyms/GymCard';
import { MembershipBanner } from '../../components/plans/MembershipBanner';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/FormField';
import { PageHero } from '../../components/ui/PageHeader';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { gymService } from '../../services/gym.service';

export default function GymsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const city = searchParams.get('city') ?? '';
  const [search, setSearch] = useState(searchParams.get('search') ?? '');
  const debouncedSearch = useDebouncedValue(search);

  const filters = { city: city || undefined, search: debouncedSearch || undefined };
  const gyms = useQuery({ queryKey: ['gyms', filters], queryFn: () => gymService.list(filters) });
  const cities = useQuery({ queryKey: ['gyms', 'cities'], queryFn: gymService.cities });

  const setCity = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('city', value);
    else next.delete('city');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearch('');
    setSearchParams({}, { replace: true });
  };

  return (
    <>
      <PageHero
        eyebrow="Partner gyms"
        title="Find your gym"
        description="Every gym below is included in your FitHub membership — train at any of them, any day."
      >
        <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-[1fr_200px]">
          <Input
            aria-label="Search gyms"
            placeholder="Search by name or area…"
            icon={Search}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            aria-label="City"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="All cities"
            options={(cities.data ?? []).map((c) => ({ value: c, label: c }))}
          />
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        <MembershipBanner
          activeText="You can train at every gym listed here."
          inactiveText="A FitHub membership gives you unlimited access to every partner gym below."
        />

        {gyms.isLoading ? (
          <PageLoader />
        ) : gyms.isError ? (
          <ErrorState error={gyms.error} onRetry={gyms.refetch} />
        ) : gyms.data.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No gyms match your search"
            description="Try a different name or city."
            action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
          />
        ) : (
          <>
            <p className="text-sm text-muted">
              Showing {gyms.data.length} gym{gyms.data.length === 1 ? '' : 's'}
              {city && ` in ${city}`}
            </p>
            <div className="stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {gyms.data.map((gym) => (
                <GymCard key={gym._id} gym={gym} />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
