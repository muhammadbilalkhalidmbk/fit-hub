import { Package } from 'lucide-react';
import { formatPKR } from '../../lib/format';
import { StatusBadge } from '../ui/Badge';
import { Media } from '../ui/Media';

/** One product line inside an order. */
export function OrderItemRow({ item, showStatus = true }) {
  return (
    <li className="flex min-w-0 items-center gap-4 py-3">
      <Media src={item.image} alt={item.name} icon={Package} tone="light" className="size-14 shrink-0 rounded-lg" iconClassName="size-6" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-fg">{item.name}</p>
        <p className="text-sm text-muted">
          {item.quantity} × {formatPKR(item.price)}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="font-semibold text-fg">{formatPKR(item.price * item.quantity)}</span>
        {showStatus && <StatusBadge status={item.status} />}
      </div>
    </li>
  );
}
