import { Crown, ExternalLink } from 'lucide-react';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useMembership } from '../../hooks/useMembership';
import { PAYMENT_LABEL } from '../../lib/constants';
import { formatDate, formatPKR } from '../../lib/format';
import { subscriptionService } from '../../services/subscription.service';

/** "active" memberships whose end date has passed are shown as expired. */
const displayStatus = (s) => (s.status === 'active' && !s.isCurrent ? 'expired' : s.status);

export default function AccountMembershipPage() {
  const { subscriptions, current, isLoading, isError, error, refetch } = useMembership();

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Membership"
        description="Your plan, payment requests and history."
        actions={<Button to="/membership">{current ? 'Renew membership' : 'Get a membership'}</Button>}
      />

      {subscriptions.length === 0 ? (
        <Card>
          <EmptyState
            icon={Crown}
            title="You don't have a membership yet"
            description="Choose a plan to unlock every partner gym and trainer booking."
            action={<Button to="/membership">View plans</Button>}
          />
        </Card>
      ) : (
        <Card title="Membership history" padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>Plan</Th>
                <Th>Status</Th>
                <Th>Period</Th>
                <Th>Payment</Th>
                <Th align="right">Amount</Th>
                <Th align="right">Receipt</Th>
              </tr>
            </thead>
            <TBody>
              {subscriptions.map((s) => (
                <tr key={s._id}>
                  <Td className="font-medium text-fg">{s.planSnapshot.name}</Td>
                  <Td>
                    <StatusBadge status={displayStatus(s)} />
                    {s.status === 'rejected' && s.rejectionReason && (
                      <p className="mt-1 max-w-xs text-xs whitespace-normal text-red-400">{s.rejectionReason}</p>
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {s.startDate ? `${formatDate(s.startDate)} – ${formatDate(s.endDate)}` : `Submitted ${formatDate(s.createdAt)}`}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {PAYMENT_LABEL[s.paymentMethod]}
                    <span className="block font-mono text-xs text-muted">{s.transactionId}</span>
                  </Td>
                  <Td align="right" className="whitespace-nowrap">
                    {formatPKR(s.planSnapshot.price)}
                  </Td>
                  <Td align="right">
                    <a
                      href={subscriptionService.receiptUrl(s._id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-fg-soft hover:text-brand-400"
                    >
                      View <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
    </>
  );
}
