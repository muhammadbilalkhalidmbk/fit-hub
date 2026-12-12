import { useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { FulfilmentCard } from '../../components/orders/FulfilmentCard';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { PageHeader } from '../../components/ui/PageHeader';
import { orderService } from '../../services/order.service';

/** Groups orders by what the seller still needs to do with their items. */
const GROUPS = {
  toShip: (o) => o.items.some((i) => i.status === 'pending'),
  inTransit: (o) => o.items.some((i) => i.status === 'shipped'),
  done: (o) => o.items.every((i) => ['delivered', 'cancelled'].includes(i.status)),
  all: () => true,
};

export default function SellerOrdersPage() {
  const [tab, setTab] = useState('toShip');
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['orders', 'seller'], queryFn: orderService.forSeller });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const count = (key) => data.filter(GROUPS[key]).length;
  const orders = data.filter(GROUPS[tab]);

  return (
    <>
      <PageHeader title="Orders" description="Only your items are shown — other sellers fulfil their own part of an order." />
      <FilterTabs
        className="mb-6 w-fit"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'toShip', label: 'To ship', count: count('toShip') },
          { value: 'inTransit', label: 'In transit', count: count('inTransit') },
          { value: 'done', label: 'Completed', count: count('done') },
          { value: 'all', label: 'All', count: data.length },
        ]}
      />

      {orders.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No orders in this list" description="New orders for your products appear under “To ship”." />
      ) : (
        <div className="stagger space-y-5">
          {orders.map((order) => (
            <FulfilmentCard key={order._id} order={order} customer={order.customer} amount={order.sellerTotal} amountLabel="Your earnings" />
          ))}
        </div>
      )}
    </>
  );
}
