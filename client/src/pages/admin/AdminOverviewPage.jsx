import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, CalendarDays, Crown, Package, Receipt, Store, UserRound, Users, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { RevenueChart } from '../../components/admin/RevenueChart';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { formatCompact, formatDate, formatPKR, shortId } from '../../lib/format';
import { adminService } from '../../services/admin.service';

function PendingTile({ to, icon: Icon, label, count }) {
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-sm card-hover"
    >
      <span className="flex size-11 items-center justify-center rounded-xl bg-surface-3 text-fg-soft">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="flex-1">
        <span className="block text-2xl font-semibold text-fg">{count}</span>
        <span className="text-sm text-muted">{label}</span>
      </span>
      {count > 0 && <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-300">Needs review</span>}
      <ArrowRight className="size-4 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

export default function AdminOverviewPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['admin', 'stats'], queryFn: adminService.stats });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const { counts, pending, revenue, monthly, recentOrders } = data;

  return (
    <>
      <PageHeader title="Admin overview" description="Platform health, approvals and revenue." />

      <StatGrid>
        <StatCard label="Total revenue" value={`PKR ${formatCompact(revenue.total)}`} icon={Wallet} hint={`${formatPKR(revenue.memberships)} from memberships`} />
        <StatCard label="Active memberships" value={counts.activeMemberships} icon={Crown} />
        <StatCard label="Orders" value={counts.orders} icon={Receipt} hint={`${formatPKR(revenue.orders)} in sales`} />
        <StatCard label="Customers" value={counts.customers} icon={Users} hint={`${counts.bookings} trainer sessions booked`} />
      </StatGrid>

      <h2 className="mt-10 mb-4 text-sm font-semibold tracking-wide text-muted uppercase">Waiting for review</h2>
      <div className="stagger grid gap-4 md:grid-cols-3">
        <PendingTile to="/admin/memberships" icon={Crown} label="Membership payments" count={pending.subscriptions} />
        <PendingTile to="/admin/trainers" icon={UserRound} label="Trainer applications" count={pending.trainers} />
        <PendingTile to="/admin/sellers" icon={Store} label="Seller applications" count={pending.sellers} />
      </div>

      <div className="mt-10">
        <RevenueChart data={monthly} />
      </div>

      <div className="stagger mt-8 grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card
          title="Latest orders"
          padded={false}
          actions={
            <Button to="/admin/orders" variant="ghost" size="sm" iconRight={ArrowRight}>
              All orders
            </Button>
          }
        >
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <TBody>
              {recentOrders.map((order) => (
                <tr key={order._id}>
                  <Td className="font-medium text-fg">{shortId(order._id)}</Td>
                  <Td>{order.user?.name ?? '—'}</Td>
                  <Td className="whitespace-nowrap">{formatDate(order.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={order.status} />
                  </Td>
                  <Td align="right" className="font-medium text-fg">
                    {formatPKR(order.total)}
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        </Card>

        <Card title="Platform">
          <ul className="space-y-3 text-sm">
            {[
              { icon: Building2, label: 'Active gyms', value: counts.gyms, to: '/admin/gyms' },
              { icon: UserRound, label: 'Approved trainers', value: counts.trainers, to: '/admin/trainers' },
              { icon: Store, label: 'Approved sellers', value: counts.sellers, to: '/admin/sellers' },
              { icon: Package, label: 'Products in shop', value: counts.products, to: '/admin/products' },
              { icon: CalendarDays, label: 'Sessions booked', value: counts.bookings },
            ].map(({ icon: Icon, label, value, to }) => (
              <li key={label} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5 text-fg-soft">
                  <Icon className="size-4 text-ink-400" aria-hidden="true" />
                  {to ? (
                    <Link to={to} className="hover:text-fg hover:underline">
                      {label}
                    </Link>
                  ) : (
                    label
                  )}
                </span>
                <span className="font-semibold text-fg tabular-nums">{value}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
