import { MapPin } from 'lucide-react';
import { formatDate, formatPKR, shortId } from '../../lib/format';
import { StatusBadge } from '../ui/Badge';
import { OrderItemRow } from './OrderItemRow';

/** A customer's order: items, totals, delivery address and optional actions. */
export function OrderCard({ order, actions }) {
  const { shippingAddress: address } = order;
  return (
    <article className="card-hover overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-2/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold text-fg">Order {shortId(order._id)}</span>
          <span className="text-muted">{formatDate(order.createdAt)}</span>
        </div>
        <StatusBadge status={order.status} />
      </header>

      <div className="px-5">
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <OrderItemRow key={item._id} item={item} showStatus={order.items.length > 1 && order.status !== 'cancelled'} />
          ))}
        </ul>
      </div>

      <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-line px-5 py-4">
        <p className="flex max-w-sm items-start gap-2 text-sm text-fg-soft">
          <MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
          <span>
            {address.fullName}, {address.address}, {address.city} · {address.phone}
          </span>
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right text-sm">
            {order.discount > 0 && (
              <p className="text-muted">
                {order.couponCode} saved {formatPKR(order.discount)}
              </p>
            )}
            <p className="text-fg-soft">
              Total <span className="ml-1 text-base font-semibold text-fg">{formatPKR(order.total)}</span>
            </p>
          </div>
          {actions}
        </div>
      </footer>
    </article>
  );
}
