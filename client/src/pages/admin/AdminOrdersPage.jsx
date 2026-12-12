import { useQuery } from '@tanstack/react-query';
import { Receipt } from 'lucide-react';
import { useState } from 'react';
import { FulfilmentCard } from '../../components/orders/FulfilmentCard';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { PageHeader } from '../../components/ui/PageHeader';
import { orderService } from '../../services/order.service';

const TABS = [
  { value: 'open', label: 'Open' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'all', label: 'All' },
];
const OPEN = ['pending', 'processing', 'shipped'];

export default function AdminOrdersPage() {
  const [tab, setTab] = useState('open');
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['orders', 'admin'], queryFn: () => orderService.list() });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const matches = (order, value) => (value === 'all' ? true : value === 'open' ? OPEN.includes(order.status) : order.status === value);
  const orders = data.filter((order) => matches(order, tab));

  return (
    <>
      <PageHeader title="Orders" description="Every order on the platform. Admins can update any item's fulfilment." />
      <FilterTabs
        className="mb-6 w-fit"
        value={tab}
        onChange={setTab}
        tabs={TABS.map((t) => ({ ...t, count: data.filter((o) => matches(o, t.value)).length }))}
      />
      {orders.length === 0 ? (
        <Card>
          <EmptyState icon={Receipt} title="No orders in this list" />
        </Card>
      ) : (
        <div className="stagger space-y-5">
          {orders.map((order) => (
            <FulfilmentCard key={order._id} order={order} customer={order.user} amount={order.total} amountLabel={order.discount > 0 ? `Total (−${order.couponCode})` : 'Total'} />
          ))}
        </div>
      )}
    </>
  );
}
