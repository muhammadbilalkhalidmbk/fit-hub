import { Building2, Clock, MapPin, UsersRound } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '../ui/Badge';
import { Media } from '../ui/Media';

export function GymCard({ gym }) {
  const extraFacilities = gym.facilities.length - 3;

  return (
    <Link
      to={`/gyms/${gym._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm card-hover"
    >
      <div className="relative overflow-hidden">
        <Media src={gym.image} alt={gym.name} icon={Building2} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-105" />
        <Badge tone="dark" icon={MapPin} className="absolute top-3 left-3">
          {gym.city}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-fg transition-colors group-hover:text-brand-400">{gym.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-fg-soft">{gym.description}</p>

        <ul className="mt-4 space-y-1.5 text-sm text-fg-soft">
          <li className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
            <span className="truncate">{gym.address}</span>
          </li>
          {gym.openingHours && (
            <li className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
              {gym.openingHours}
            </li>
          )}
          {gym.trainerCount !== undefined && (
            <li className="flex items-center gap-2">
              <UsersRound className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
              {gym.trainerCount} trainer{gym.trainerCount === 1 ? '' : 's'}
            </li>
          )}
        </ul>

        {gym.facilities.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
            {gym.facilities.slice(0, 3).map((facility) => (
              <Badge key={facility}>{facility}</Badge>
            ))}
            {extraFacilities > 0 && <Badge tone="brand">+{extraFacilities} more</Badge>}
          </div>
        )}
      </div>
    </Link>
  );
}
