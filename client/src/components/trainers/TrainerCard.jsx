import { Building2, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { AVAILABILITY_LABEL } from '../../lib/constants';
import { formatPKR } from '../../lib/format';
import { Badge } from '../ui/Badge';
import { Media } from '../ui/Media';
import { RatingStars } from '../ui/Rating';

export function TrainerCard({ trainer }) {
  return (
    <Link
      to={`/trainers/${trainer._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm card-hover"
    >
      <div className="relative overflow-hidden">
        <Media src={trainer.image} alt={trainer.user.name} icon={UserRound} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105" iconClassName="size-14" />
        <Badge tone="dark" className="absolute top-3 left-3">
          {AVAILABILITY_LABEL[trainer.availability]}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-fg transition-colors group-hover:text-brand-400">
              {trainer.user.name}
            </h3>
            <p className="truncate text-sm font-medium text-fg-soft">{trainer.specialization}</p>
          </div>
          <p className="shrink-0 text-right">
            <span className="block text-lg font-semibold text-fg">{formatPKR(trainer.hourlyRate)}</span>
            <span className="text-xs text-muted">per hour</span>
          </p>
        </div>
        <RatingStars value={trainer.rating.average} count={trainer.rating.count} className="mt-3" />
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4 text-sm text-fg-soft">
          <span className="flex min-w-0 items-center gap-1.5">
            <Building2 className="size-4 shrink-0 text-ink-400" aria-hidden="true" />
            <span className="truncate">{trainer.gym ? trainer.gym.name : 'Independent coach'}</span>
          </span>
          <span className="shrink-0">{trainer.experienceYears} yrs exp.</span>
        </div>
      </div>
    </Link>
  );
}
