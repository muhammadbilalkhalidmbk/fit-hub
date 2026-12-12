import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, Clock, Crown, ShoppingBag, Wallet } from 'lucide-react';
import { BookingCard } from '../../components/bookings/BookingCard';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { useMembership } from '../../hooks/useMembership';
import { formatDate, formatPKR, pluralize, shortId } from '../../lib/format';
import { bookingService } from '../../services/booking.service';
import { orderService } from '../../services/order.service';

const DAY = 24 * 60 * 60 * 1000;

function MembershipCard() {
  const { current, pending, isLoading } = useMembership();
  if (isLoading) return null;

  if (current) {
    const daysLeft = Math.max(0, Math.ceil((new Date(current.endDate) - Date.now()) / DAY));
    return (
      <div className="relative overflow-hidden rounded-2xl bg-ink-950 p-6 text-white">
        <Crown className="absolute -right-4 -bottom-6 size-36 text-white/5" aria-hidden="true" />
        <p className="text-sm text-ink-400">Your membership</p>
        <p className="mt-1 font-display text-4xl font-bold uppercase">{current.planSnapshot.name}</p>
        <p className="mt-4 text-sm text-ink-300">
          <span className="text-2xl font-semibold text-brand-400">{daysLeft}</span> days left · valid until {formatDate(current.endDate)}
        </p>
        <Button to="/membership" variant="outline" size="sm" className="mt-5">
          Renew or upgrade
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-6">
      <p className="flex items-center gap-2 font-semibold text-fg">
        {pending ? <Clock className="size-5 text-amber-300" aria-hidden="true" /> : <Crown className="size-5 text-ink-400" aria-hidden="true" />}
        {pending ? 'Payment under review' : 'No active membership'}
      </p>
      <p className="mt-1 text-sm text-fg-soft">
        {pending
          ? `Your ${pending.planSnapshot.name} request is being verified — usually within 24 hours.`
          : 'Get unlimited access to every partner gym and book trainers.'}
      </p>
      <Button to={pending ? '/account/membership' : '/membership'} size="sm" variant="dark" className="mt-4">
        {pending ? 'View status' : 'Choose a plan'}
      </Button>
    </div>
  );
}

export default function AccountOverviewPage() {
  const { user } = useAuth();
  const bookings = useQuery({ queryKey: ['bookings', 'mine'], queryFn: bookingService.mine });
  const orders = useQuery({ queryKey: ['orders', 'mine'], queryFn: orderService.mine });

  if (bookings.isLoading || orders.isLoading) return <PageLoader />;

  const now = Date.now();
  const upcoming = (bookings.data ?? [])
    .filter((b) => ['pending', 'confirmed'].includes(b.status) && new Date(b.sessionDate) > now)
    .sort((a, b) => new Date(a.sessionDate) - new Date(b.sessionDate));
  const allOrders = orders.data ?? [];
  const openOrders = allOrders.filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const spent = allOrders.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0);

  return (
    <>
      <PageHeader title={`Hi, ${user.name.split(' ')[0]}`} description="Here's what's happening with your training." />

      <div className="grid gap-6 2xl:grid-cols-[1fr_320px]">
        <StatGrid className="lg:grid-cols-3">
          <StatCard label="Upcoming sessions" value={upcoming.length} icon={CalendarDays} />
          <StatCard label="Open orders" value={openOrders.length} icon={ShoppingBag} hint={pluralize(allOrders.length, 'order') + ' in total'} />
          <StatCard label="Spent in shop" value={formatPKR(spent)} icon={Wallet} className="col-span-2 lg:col-span-1" />
        </StatGrid>
        <MembershipCard />
      </div>

      <div className="stagger mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="Next sessions" actions={<Button to="/account/bookings" variant="ghost" size="sm" iconRight={ArrowRight}>All sessions</Button>}>
          {upcoming.length === 0 ? (
            <EmptyState icon={CalendarDays} title="No upcoming sessions" description="Book a trainer to plan your next workout." action={<Button to="/trainers" variant="secondary">Find a trainer</Button>} className="py-6" />
          ) : (
            <div className="space-y-3">
              {upcoming.slice(0, 3).map((booking) => (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  person={{ name: booking.trainer?.user?.name ?? 'Trainer', image: booking.trainer?.image }}
                  subtitle={booking.trainer?.specialization}
                />
              ))}
            </div>
          )}
        </Card>

        <Card title="Recent orders" actions={<Button to="/account/orders" variant="ghost" size="sm" iconRight={ArrowRight}>All orders</Button>}>
          {allOrders.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No orders yet" description="Supplements and gear, delivered to your door." action={<Button to="/shop" variant="secondary">Visit the shop</Button>} className="py-6" />
          ) : (
            <ul className="divide-y divide-line">
              {allOrders.slice(0, 4).map((order) => (
                <li key={order._id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-medium text-fg">Order {shortId(order._id)}</p>
                    <p className="truncate text-sm text-muted">
                      {formatDate(order.createdAt)} · {pluralize(order.items.reduce((n, i) => n + i.quantity, 0), 'item')}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-semibold text-fg">{formatPKR(order.total)}</span>
                    <StatusBadge status={order.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
