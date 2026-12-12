import { MessageSquareText } from 'lucide-react';
import { formatDate } from '../../lib/format';
import { EmptyState } from '../ui/Feedback';
import { Avatar } from '../ui/Media';
import { RatingStars } from '../ui/Rating';

export function ReviewList({ reviews }) {
  if (reviews.length === 0) {
    return (
      <EmptyState
        icon={MessageSquareText}
        title="No reviews yet"
        description="Reviews appear here after members complete sessions."
        className="py-8"
      />
    );
  }

  return (
    <ul className="divide-y divide-line">
      {reviews.map((review) => (
        <li key={review._id} className="flex gap-4 py-5 first:pt-0 last:pb-0">
          <Avatar name={review.customer?.name ?? 'Member'} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium text-fg">{review.customer?.name ?? 'FitHub member'}</p>
              <time className="text-xs text-muted" dateTime={review.createdAt}>
                {formatDate(review.createdAt)}
              </time>
            </div>
            <RatingStars value={review.rating} showValue={false} className="mt-1" />
            {review.comment && <p className="mt-2 text-sm leading-relaxed text-fg-soft">{review.comment}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
