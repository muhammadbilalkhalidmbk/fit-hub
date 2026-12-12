import { useQuery } from '@tanstack/react-query';
import { Eye, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormField';
import { Avatar } from '../../components/ui/Media';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate, formatDateTime, formatPKR, shortId } from '../../lib/format';
import { adminService } from '../../services/admin.service';

function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-2 text-sm font-semibold text-fg">{title}</h3>
      {children}
    </section>
  );
}

function CustomerDetails({ customerId }) {
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'customer', customerId], queryFn: () => adminService.customer(customerId) });
  if (isLoading) return <PageLoader className="min-h-60" />;

  const { customer, subscriptions, orders, bookings } = data;
  const empty = <p className="text-sm text-muted">None yet.</p>;
  const rowClass = 'flex items-center justify-between gap-3 py-2 text-sm';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name={customer.name} size="lg" />
        <div>
          <p className="text-lg font-semibold text-fg">{customer.name}</p>
          <p className="text-sm text-muted">
            {customer.email} · {customer.phone}
          </p>
          <p className="text-xs text-muted">Member since {formatDate(customer.createdAt)}</p>
        </div>
      </div>

      <Section title="Memberships">
        {subscriptions.length === 0
          ? empty
          : (
            <ul className="divide-y divide-line">
              {subscriptions.map((s) => (
                <li key={s._id} className={rowClass}>
                  <span>
                    {s.planSnapshot.name} · {formatPKR(s.planSnapshot.price)}
                    {s.endDate && <span className="text-muted"> · until {formatDate(s.endDate)}</span>}
                  </span>
                  <StatusBadge status={s.status === 'active' && !s.isCurrent ? 'expired' : s.status} />
                </li>
              ))}
            </ul>
          )}
      </Section>

      <Section title={`Orders (${orders.length})`}>
        {orders.length === 0
          ? empty
          : (
            <ul className="divide-y divide-line">
              {orders.map((o) => (
                <li key={o._id} className={rowClass}>
                  <span>
                    {shortId(o._id)} · {formatDate(o.createdAt)} · {o.items.length} item(s)
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-medium">{formatPKR(o.total)}</span>
                    <StatusBadge status={o.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
      </Section>

      <Section title={`Trainer sessions (${bookings.length})`}>
        {bookings.length === 0
          ? empty
          : (
            <ul className="divide-y divide-line">
              {bookings.map((b) => (
                <li key={b._id} className={rowClass}>
                  <span>
                    {b.trainer?.user?.name ?? 'Former trainer'} · {formatDateTime(b.sessionDate)}
                  </span>
                  <StatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
      </Section>
    </div>
  );
}

export default function AdminCustomersPage() {
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [viewing, setViewing] = useState(null);
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['admin', 'customers'], queryFn: adminService.customers });

  const setStatus = useApiMutation(({ id, isActive }) => adminService.setUserStatus(id, isActive), {
    invalidate: [['admin', 'customers']],
    successMessage: (user) => `${user.name} ${user.isActive ? 'reactivated' : 'deactivated'}`,
  });

  const handleToggle = async (customer) => {
    if (customer.isActive) {
      const ok = await confirm({
        title: `Deactivate ${customer.name}?`,
        message: 'They will be logged out and unable to sign in until reactivated.',
        confirmLabel: 'Deactivate',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setStatus.mutate({ id: customer._id, isActive: !customer.isActive });
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const term = search.trim().toLowerCase();
  const customers = term
    ? data.filter((c) => c.name.toLowerCase().includes(term) || c.email.includes(term) || c.phone?.includes(term))
    : data;

  return (
    <>
      <PageHeader title="Customers" description="Members, their activity and account status." />

      <StatGrid className="mb-6">
        <StatCard label="Customers" value={data.length} />
        <StatCard label="With active membership" value={data.filter((c) => c.membership).length} />
        <StatCard label="Have ordered" value={data.filter((c) => c.orderCount > 0).length} />
        <StatCard label="Deactivated" value={data.filter((c) => !c.isActive).length} />
      </StatGrid>

      <Card
        padded={false}
        title={`${customers.length} customers`}
        actions={<Input aria-label="Search customers" placeholder="Name, email or phone" icon={Search} value={search} onChange={(e) => setSearch(e.target.value)} className="w-64" />}
      >
        {customers.length === 0 ? (
          <EmptyState icon={Users} title="No customers found" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Customer</Th>
                <Th>Membership</Th>
                <Th align="right">Orders</Th>
                <Th align="right">Sessions</Th>
                <Th>Joined</Th>
                <Th>Status</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <TBody>
              {customers.map((customer) => (
                <tr key={customer._id}>
                  <Td>
                    <p className="font-medium text-fg">{customer.name}</p>
                    <p className="text-xs text-muted">
                      {customer.email} · {customer.phone}
                    </p>
                  </Td>
                  <Td className="whitespace-nowrap">
                    {customer.membership ? (
                      <>
                        <Badge tone="success">{customer.membership.plan}</Badge>
                        <p className="mt-1 text-xs text-muted">until {formatDate(customer.membership.endDate)}</p>
                      </>
                    ) : (
                      <span className="text-ink-400">None</span>
                    )}
                  </Td>
                  <Td align="right" className="whitespace-nowrap">
                    {customer.orderCount}
                    {customer.totalSpent > 0 && <p className="text-xs text-muted">{formatPKR(customer.totalSpent)}</p>}
                  </Td>
                  <Td align="right">{customer.bookingCount}</Td>
                  <Td className="whitespace-nowrap">{formatDate(customer.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={customer.isActive ? 'active' : 'suspended'} />
                  </Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      <IconButton icon={Eye} label={`View ${customer.name}`} size="sm" onClick={() => setViewing(customer._id)} />
                      <Button variant={customer.isActive ? 'danger-ghost' : 'secondary'} size="sm" onClick={() => handleToggle(customer)}>
                        {customer.isActive ? 'Deactivate' : 'Reactivate'}
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title="Customer details" size="lg">
        {viewing && <CustomerDetails customerId={viewing} />}
      </Modal>
    </>
  );
}
