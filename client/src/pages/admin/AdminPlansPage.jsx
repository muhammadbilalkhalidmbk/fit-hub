import { useQuery } from '@tanstack/react-query';
import { Crown, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PlanForm } from '../../components/plans/PlanForm';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatPKR } from '../../lib/format';
import { planService } from '../../services/plan.service';

export default function AdminPlansPage() {
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null);
  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['plans', 'admin'],
    queryFn: () => planService.list({ scope: 'all' }),
  });

  const remove = useApiMutation(planService.remove, { invalidate: [['plans']], successMessage: 'Plan deleted' });

  const handleDelete = async (plan) => {
    const ok = await confirm({
      title: `Delete the ${plan.name} plan?`,
      message: 'Plans that customers have already bought cannot be deleted — make them unavailable instead.',
      confirmLabel: 'Delete plan',
      tone: 'danger',
    });
    if (ok) remove.mutate(plan._id);
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Membership plans"
        description="Pricing and features shown on the membership page."
        actions={
          <Button icon={Plus} onClick={() => setEditing({})}>
            New plan
          </Button>
        }
      />

      <Card padded={false}>
        {data.length === 0 ? (
          <EmptyState icon={Crown} title="No plans yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Plan</Th>
                <Th align="right">Duration</Th>
                <Th align="right">Price</Th>
                <Th align="right">Per month</Th>
                <Th>Status</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <TBody>
              {data.map((plan) => (
                <tr key={plan._id}>
                  <Td>
                    <p className="flex items-center gap-2 font-medium text-fg">
                      {plan.name}
                      {plan.isPopular && (
                        <Badge tone="brand" icon={Sparkles}>
                          Popular
                        </Badge>
                      )}
                    </p>
                    <p className="text-xs text-muted">{plan.features.length} features</p>
                  </Td>
                  <Td align="right">{plan.durationMonths} mo</Td>
                  <Td align="right" className="font-medium text-fg">
                    {formatPKR(plan.price)}
                  </Td>
                  <Td align="right">{formatPKR(plan.price / plan.durationMonths)}</Td>
                  <Td>
                    <StatusBadge status={plan.isActive ? 'active' : 'inactive'} />
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-1">
                      <IconButton icon={Pencil} label={`Edit ${plan.name}`} size="sm" onClick={() => setEditing(plan)} />
                      <IconButton icon={Trash2} label={`Delete ${plan.name}`} size="sm" variant="danger-ghost" onClick={() => handleDelete(plan)} />
                    </div>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?._id ? 'Edit plan' : 'New plan'}>
        <PlanForm plan={editing?._id ? editing : null} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </Modal>
    </>
  );
}
