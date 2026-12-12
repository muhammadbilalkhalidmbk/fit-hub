import { useQuery } from '@tanstack/react-query';
import { Check, ExternalLink, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { Avatar } from '../../components/ui/Media';
import { PageHeader } from '../../components/ui/PageHeader';
import { RatingStars } from '../../components/ui/Rating';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { AVAILABILITY_LABEL } from '../../lib/constants';
import { formatPKR } from '../../lib/format';
import { trainerService } from '../../services/trainer.service';

const INVALIDATE = [['trainers'], ['admin']];

export default function AdminTrainersPage() {
  const [tab, setTab] = useState('pending');
  const confirm = useConfirm();
  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['trainers', 'admin'],
    queryFn: () => trainerService.list({ scope: 'all' }),
  });

  const setApproval = useApiMutation(({ id, isApproved }) => trainerService.setApproval(id, isApproved), {
    invalidate: INVALIDATE,
    successMessage: (trainer) => (trainer.isApproved ? `${trainer.user.name} approved` : `${trainer.user.name}'s approval revoked`),
  });
  const remove = useApiMutation(trainerService.remove, { invalidate: INVALIDATE, successMessage: 'Trainer deleted' });

  const handleRevoke = async (trainer) => {
    const ok = await confirm({
      title: `Revoke approval for ${trainer.user.name}?`,
      message: 'Their profile will be hidden and members will no longer be able to book them.',
      confirmLabel: 'Revoke approval',
      tone: 'danger',
    });
    if (ok) setApproval.mutate({ id: trainer._id, isApproved: false });
  };

  const handleDelete = async (trainer) => {
    const ok = await confirm({
      title: `Delete ${trainer.user.name}?`,
      message: 'This permanently deletes the trainer account. Trainers with booking history can only be revoked.',
      confirmLabel: 'Delete trainer',
      tone: 'danger',
    });
    if (ok) remove.mutate(trainer._id);
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const pending = data.filter((t) => !t.isApproved);
  const approved = data.filter((t) => t.isApproved);
  const shown = { pending, approved, all: data }[tab];

  return (
    <>
      <PageHeader title="Trainers" description="Review applications and manage trainer profiles." />
      <FilterTabs
        className="mb-6 w-fit"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'pending', label: 'Applications', count: pending.length },
          { value: 'approved', label: 'Approved', count: approved.length },
          { value: 'all', label: 'All', count: data.length },
        ]}
      />

      {shown.length === 0 ? (
        <Card>
          <EmptyState icon={UserRound} title={tab === 'pending' ? 'No applications to review' : 'No trainers here'} />
        </Card>
      ) : (
        <Card padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>Trainer</Th>
                <Th>Specialization</Th>
                <Th>Gym</Th>
                <Th align="right">Rate</Th>
                <Th>Rating</Th>
                <Th>Status</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <TBody>
              {shown.map((trainer) => (
                <tr key={trainer._id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar src={trainer.image} name={trainer.user.name} />
                      <div className="min-w-0">
                        <p className="font-medium text-fg">{trainer.user.name}</p>
                        <p className="text-xs text-muted">{trainer.user.email}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <p className="text-fg">{trainer.specialization}</p>
                    <p className="text-xs text-muted">
                      {trainer.experienceYears} yrs · {AVAILABILITY_LABEL[trainer.availability]}
                    </p>
                  </Td>
                  <Td className="whitespace-nowrap">{trainer.gym?.name ?? 'Independent'}</Td>
                  <Td align="right" className="whitespace-nowrap">
                    {formatPKR(trainer.hourlyRate)}
                  </Td>
                  <Td className="whitespace-nowrap">
                    <RatingStars value={trainer.rating.average} count={trainer.rating.count} />
                  </Td>
                  <Td>
                    <StatusBadge status={trainer.isApproved ? 'approved' : 'pending'} />
                  </Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      {trainer.isApproved ? (
                        <Button variant="danger-ghost" size="sm" onClick={() => handleRevoke(trainer)}>
                          Revoke
                        </Button>
                      ) : (
                        <Button size="sm" icon={Check} onClick={() => setApproval.mutate({ id: trainer._id, isApproved: true })}>
                          Approve
                        </Button>
                      )}
                      <IconButton icon={ExternalLink} label="View public profile" size="sm" onClick={() => window.open(`/trainers/${trainer._id}`, '_blank')} />
                      <IconButton icon={Trash2} label={`Delete ${trainer.user.name}`} size="sm" variant="danger-ghost" onClick={() => handleDelete(trainer)} />
                    </div>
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
