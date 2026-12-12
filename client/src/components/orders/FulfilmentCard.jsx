import { CheckCheck, MapPin, Truck, X } from 'lucide-react';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate, formatPKR, shortId } from '../../lib/format';
import { orderService } from '../../services/order.service';
import { StatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { OrderItemRow } from './OrderItemRow';

/** Ship / deliver / cancel buttons, based on the items' current statuses. */
function FulfilmentActions({ order }) {
  const confirm = useConfirm();
  const update = useApiMutation((status) => orderService.updateStatus(order._id, status), {
    invalidate: [['orders'], ['seller'], ['admin'], ['products']],
    successMessage: (_data, status) => `Items marked as ${status}`,
  });

  const canShip = order.items.some((item) => item.status === 'pending');
  const canDeliver = order.items.some((item) => item.status === 'shipped');

  const cancel = async () => {
    const ok = await confirm({
      title: 'Cancel the unshipped items?',
      message: 'Items that have not shipped will be cancelled and returned to stock.',
      confirmLabel: 'Cancel items',
      tone: 'danger',
    });
    if (ok) update.mutate('cancelled');
  };

  if (!canShip && !canDeliver) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {canShip && (
        <>
          <Button variant="danger-ghost" size="sm" icon={X} onClick={cancel} disabled={update.isPending}>
            Cancel
          </Button>
          <Button size="sm" variant="dark" icon={Truck} loading={update.isPending && update.variables === 'shipped'} onClick={() => update.mutate('shipped')}>
            Mark shipped
          </Button>
        </>
      )}
      {canDeliver && (
        <Button size="sm" icon={CheckCheck} loading={update.isPending && update.variables === 'delivered'} onClick={() => update.mutate('delivered')}>
          Mark delivered
        </Button>
      )}
    </div>
  );
}

/** An order as seen by whoever fulfils it (a seller or an admin). */
export function FulfilmentCard({ order, customer, amount, amountLabel = 'Total' }) {
  const address = order.shippingAddress;
  return (
    <article className="card-hover overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-2/60 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-semibold text-fg">Order {shortId(order._id)}</span>
          <span className="text-muted">{formatDate(order.createdAt)}</span>
          {customer && (
            <span className="text-fg-soft">
              {customer.name} · {customer.email}
            </span>
          )}
        </div>
        <StatusBadge status={order.status} />
      </header>

      <div className="grid grid-cols-1 gap-x-8 px-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <OrderItemRow key={item._id} item={item} />
          ))}
        </ul>
        <div className="min-w-0 border-t border-line py-4 text-sm break-words md:border-t-0 md:border-l md:pl-6">
          <p className="mb-1 flex items-center gap-1.5 font-medium text-fg">
            <MapPin className="size-4 text-ink-400" aria-hidden="true" /> Deliver to
          </p>
          <p className="text-fg-soft">
            {address.fullName}
            <br />
            {address.address}, {address.city}
            <br />
            {address.phone}
          </p>
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-4">
        <p className="text-sm text-fg-soft">
          {amountLabel} <span className="ml-1 text-base font-semibold text-fg">{formatPKR(amount)}</span>
          <span className="ml-2 text-xs text-muted">Cash on delivery</span>
        </p>
        <FulfilmentActions order={order} />
      </footer>
    </article>
  );
}
