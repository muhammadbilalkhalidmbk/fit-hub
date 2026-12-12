import { useQuery } from '@tanstack/react-query';
import { CircleCheck, ShoppingBag } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { OrderCard } from '../../components/orders/OrderCard';
import { Button } from '../../components/ui/Button';
import { Alert, EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { shortId } from '../../lib/format';
import { orderService } from '../../services/order.service';

export default function AccountOrdersPage() {
  const [searchParams] = useSearchParams();
  const placedId = searchParams.get('placed');
  const confirm = useConfirm();
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['orders', 'mine'], queryFn: orderService.mine });

  const cancel = useApiMutation(orderService.cancel, {
    invalidate: [['orders'], ['products'], ['product']],
    successMessage: 'Order cancelled',
  });

  const handleCancel = async (order) => {
    const ok = await confirm({
      title: `Cancel order ${shortId(order._id)}?`,
      message: 'Nothing has shipped yet, so the whole order will be cancelled.',
      confirmLabel: 'Cancel order',
      cancelLabel: 'Keep order',
      tone: 'danger',
    });
    if (ok) cancel.mutate(order._id);
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader title="My orders" description="Track deliveries and manage your orders." />

      {placedId && data.some((o) => o._id === placedId) && (
        <Alert tone="success" icon={CircleCheck} title={`Order ${shortId(placedId)} placed successfully`} className="mb-6">
          The seller will ship it soon. Pay in cash when it arrives.
        </Alert>
      )}

      {data.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders yet"
          description="When you buy something from the shop it will show up here."
          action={<Button to="/shop">Visit the shop</Button>}
        />
      ) : (
        <div className="stagger space-y-5">
          {data.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              actions={
                order.status === 'pending' && (
                  <Button variant="danger-ghost" size="sm" onClick={() => handleCancel(order)} disabled={cancel.isPending}>
                    Cancel order
                  </Button>
                )
              }
            />
          ))}
        </div>
      )}
    </>
  );
}
