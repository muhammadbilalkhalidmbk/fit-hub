import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Boxes, Clock, PackageCheck, Truck, TriangleAlert, Wallet } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Alert, EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import { useAuth } from '../../context/AuthContext';
import { formatPKR } from '../../lib/format';
import { sellerService } from '../../services/seller.service';

export default function SellerOverviewPage() {
  const { profile } = useAuth();
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['seller', 'stats'], queryFn: sellerService.myStats });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const { stats, lowStock } = data;

  return (
    <>
      <PageHeader
        title={profile?.businessName ?? 'Your store'}
        description="Sales, fulfilment and inventory at a glance."
        actions={<Button to="/seller/products">Manage products</Button>}
      />

      {profile && !profile.isApproved && (
        <Alert tone="warning" icon={Clock} title="Your store is awaiting approval" className="mb-6">
          You'll be able to add products once an admin approves your seller account.
        </Alert>
      )}

      <StatGrid>
        <StatCard label="Revenue" value={formatPKR(stats.revenue)} icon={Wallet} hint="Excludes cancelled items" />
        <StatCard label="Orders" value={stats.orders} icon={PackageCheck} hint={`${stats.unitsSold} units sold`} />
        <StatCard label="Items to ship" value={stats.pendingItems} icon={Truck} />
        <StatCard label="Products listed" value={stats.products} icon={Boxes} hint={`${stats.activeProducts} visible in shop`} />
      </StatGrid>

      <div className="stagger mt-8 grid gap-6 lg:grid-cols-2">
        <Card
          title="Fulfilment"
          actions={
            <Button to="/seller/orders" variant="ghost" size="sm" iconRight={ArrowRight}>
              View orders
            </Button>
          }
        >
          {stats.pendingItems > 0 ? (
            <Alert tone="info" icon={Truck} title={`${stats.pendingItems} item${stats.pendingItems > 1 ? 's' : ''} waiting to be shipped`}>
              Ship them soon to keep customers happy.
            </Alert>
          ) : (
            <EmptyState icon={PackageCheck} title="Nothing to ship right now" className="py-6" />
          )}
        </Card>

        <Card title="Low stock" description="Products with fewer than 10 units left">
          {lowStock.length === 0 ? (
            <EmptyState icon={Boxes} title="Stock levels look healthy" className="py-6" />
          ) : (
            <ul className="divide-y divide-line">
              {lowStock.map((product) => (
                <li key={product._id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="flex min-w-0 items-center gap-2 text-sm text-fg-soft">
                    <TriangleAlert className="size-4 shrink-0 text-amber-300" aria-hidden="true" />
                    <span className="truncate">{product.name}</span>
                  </span>
                  <Badge tone={product.stock === 0 ? 'danger' : 'warning'}>{product.stock === 0 ? 'Out of stock' : `${product.stock} left`}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
