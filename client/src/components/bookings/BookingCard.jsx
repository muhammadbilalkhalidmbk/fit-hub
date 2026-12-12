import { CalendarDays, Clock, MapPin, Video } from 'lucide-react';
import { formatDateTime, formatPKR } from '../../lib/format';
import { StatusBadge } from '../ui/Badge';
import { Avatar } from '../ui/Media';

/**
 * A training session. `person` is whoever is on the other side
 * (the trainer for members, the member for trainers).
 */
export function BookingCard({ booking, person, subtitle, actions }) {
  const ModeIcon = booking.mode === 'online' ? Video : MapPin;
  return (
    <article className="card-hover flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <Avatar src={person.image} name={person.name} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-fg">{person.name}</h3>
            <StatusBadge status={booking.status} />
          </div>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-soft">
            <li className="flex items-center gap-1.5">
              <CalendarDays className="size-4 text-ink-400" aria-hidden="true" />
              {formatDateTime(booking.sessionDate)}
            </li>
            <li className="flex items-center gap-1.5">
              <Clock className="size-4 text-ink-400" aria-hidden="true" />
              {booking.durationHours}h
            </li>
            <li className="flex items-center gap-1.5">
              <ModeIcon className="size-4 text-ink-400" aria-hidden="true" />
              {booking.mode === 'online' ? 'Online' : 'In person'}
            </li>
            <li className="font-medium text-fg">{formatPKR(booking.totalCost)}</li>
          </ul>
          {booking.notes && <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-sm text-fg-soft">“{booking.notes}”</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">{actions}</div>}
    </article>
  );
}
