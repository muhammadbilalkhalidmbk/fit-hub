import { useQuery } from '@tanstack/react-query';
import { Check, Crown, ExternalLink, FileImage, X } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { Textarea } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { PAYMENT_LABEL } from '../../lib/constants';
import { formatDate, formatPKR } from '../../lib/format';
import { subscriptionService } from '../../services/subscription.service';

const TABS = [
  { value: 'pending', label: 'Pending review' },
  { value: 'active', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: '', label: 'All' },
];
const INVALIDATE = [['subscriptions'], ['admin']];

function ReceiptModal({ subscription, onClose }) {
  const approve = useApiMutation(() => subscriptionService.approve(subscription._id), {
    invalidate: INVALIDATE,
    successMessage: 'Membership approved',
    onSuccess: onClose,
  });
  const url = subscription && subscriptionService.receiptUrl(subscription._id);

  return (
    <Modal open={Boolean(subscription)} onClose={onClose} title="Payment receipt" size="lg">
      {subscription && (
        <div className="space-y-5">
          <dl className="grid gap-3 rounded-xl bg-surface-2 p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted">Member</dt>
              <dd className="font-medium text-fg">{subscription.user?.name}</dd>
            </div>
            <div>
              <dt className="text-muted">Amount due</dt>
              <dd className="font-medium text-fg">{formatPKR(subscription.planSnapshot.price)}</dd>
            </div>
            <div>
              <dt className="text-muted">{PAYMENT_LABEL[subscription.paymentMethod]} transaction</dt>
              <dd className="font-mono font-medium text-fg">{subscription.transactionId}</dd>
            </div>
          </dl>
          <img src={url} alt={`Payment receipt from ${subscription.user?.name}`} className="max-h-[60vh] w-full rounded-xl border border-line bg-surface-2 object-contain" />
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="ghost" icon={ExternalLink} onClick={() => window.open(url, '_blank', 'noopener')}>
              Open full size
            </Button>
            {subscription.status === 'pending' && (
              <Button icon={Check} loading={approve.isPending} onClick={() => approve.mutate()}>
                Approve membership
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function RejectForm({ subscription, onClose }) {
  const form = useForm({ reason: '' });
  const reject = useApiMutation(({ reason }) => subscriptionService.reject(subscription._id, reason), {
    form,
    invalidate: INVALIDATE,
    successMessage: 'Request rejected',
    onSuccess: onClose,
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        reject.mutate(form.values);
      }}
      className="space-y-4"
    >
      <Textarea label="Reason" required rows={3} placeholder="e.g. Amount received does not match the plan price" {...form.register('reason')} />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" loading={reject.isPending}>
          Reject request
        </Button>
      </div>
    </form>
  );
}

function RejectModal({ subscription, onClose }) {
  return (
    <Modal open={Boolean(subscription)} onClose={onClose} title="Reject payment" description="The member will see this reason." size="sm">
      {subscription && <RejectForm subscription={subscription} onClose={onClose} />}
    </Modal>
  );
}

export default function AdminMembershipsPage() {
  const [status, setStatus] = useState('pending');
  const [viewing, setViewing] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['subscriptions', 'admin', status],
    queryFn: () => subscriptionService.list(status ? { status } : {}),
  });

  const approve = useApiMutation(subscriptionService.approve, { invalidate: INVALIDATE, successMessage: 'Membership approved' });

  return (
    <>
      <PageHeader title="Memberships" description="Verify payment receipts and activate memberships." />
      <FilterTabs className="mb-6 w-fit" tabs={TABS} value={status} onChange={setStatus} />

      {isLoading ? (
        <PageLoader />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : data.length === 0 ? (
        <Card>
          <EmptyState icon={Crown} title={status === 'pending' ? 'No payments waiting for review' : 'Nothing to show'} />
        </Card>
      ) : (
        <Card padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Plan</Th>
                <Th>Payment</Th>
                <Th>Submitted</Th>
                <Th>Status</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <TBody>
              {data.map((s) => (
                <tr key={s._id}>
                  <Td>
                    <p className="font-medium text-fg">{s.user?.name ?? 'Deleted user'}</p>
                    <p className="text-xs text-muted">{s.user?.email}</p>
                  </Td>
                  <Td className="whitespace-nowrap">
                    <p className="font-medium text-fg">{s.planSnapshot.name}</p>
                    <p className="text-xs text-muted">{formatPKR(s.planSnapshot.price)}</p>
                  </Td>
                  <Td className="whitespace-nowrap">
                    {PAYMENT_LABEL[s.paymentMethod]}
                    <p className="font-mono text-xs text-muted">{s.transactionId}</p>
                  </Td>
                  <Td className="whitespace-nowrap">{formatDate(s.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={s.status === 'active' && !s.isCurrent ? 'expired' : s.status} />
                    {s.status === 'active' && <p className="mt-1 text-xs whitespace-nowrap text-muted">until {formatDate(s.endDate)}</p>}
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" icon={FileImage} onClick={() => setViewing(s)}>
                        Receipt
                      </Button>
                      {s.status === 'pending' && (
                        <>
                          <Button variant="danger-ghost" size="sm" icon={X} onClick={() => setRejecting(s)}>
                            Reject
                          </Button>
                          <Button size="sm" icon={Check} loading={approve.isPending && approve.variables === s._id} onClick={() => approve.mutate(s._id)}>
                            Approve
                          </Button>
                        </>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        </Card>
      )}

      <ReceiptModal subscription={viewing} onClose={() => setViewing(null)} />
      <RejectModal subscription={rejecting} onClose={() => setRejecting(null)} />
    </>
  );
}
