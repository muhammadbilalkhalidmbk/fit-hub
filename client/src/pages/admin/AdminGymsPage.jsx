import { useQuery } from '@tanstack/react-query';
import { Building2, MapPin, Pencil, Plus, Trash2, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { GymForm } from '../../components/gyms/GymForm';
import { StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Media } from '../../components/ui/Media';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { gymService } from '../../services/gym.service';

export default function AdminGymsPage() {
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null); // null = closed, {} = new gym
  const { data = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['gyms', 'admin'],
    queryFn: () => gymService.list({ scope: 'all' }),
  });

  const remove = useApiMutation(gymService.remove, { invalidate: [['gyms'], ['trainers'], ['admin']], successMessage: 'Gym deleted' });

  const handleDelete = async (gym) => {
    const ok = await confirm({
      title: `Delete ${gym.name}?`,
      message:
        gym.trainerCount > 0
          ? `${gym.trainerCount} trainer(s) work here — they will become independent coaches. To hide the gym temporarily, edit it and turn off "Listed publicly".`
          : 'This permanently removes the gym from FitHub.',
      confirmLabel: 'Delete gym',
      tone: 'danger',
    });
    if (ok) remove.mutate(gym._id);
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader
        title="Gyms"
        description="Partner gyms included in every membership."
        actions={
          <Button icon={Plus} onClick={() => setEditing({})}>
            Add gym
          </Button>
        }
      />

      {data.length === 0 ? (
        <Card>
          <EmptyState icon={Building2} title="No gyms yet" action={<Button icon={Plus} onClick={() => setEditing({})}>Add your first gym</Button>} />
        </Card>
      ) : (
        <div className="stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((gym) => (
            <article key={gym._id} className="card-hover overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
              <Media src={gym.image} alt={gym.name} icon={Building2} className="aspect-[16/9] w-full" />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-fg">{gym.name}</h2>
                  <StatusBadge status={gym.isActive ? 'active' : 'hidden'} />
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-fg-soft">
                  <MapPin className="size-4 text-ink-400" aria-hidden="true" /> {gym.address}, {gym.city}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-fg-soft">
                  <UsersRound className="size-4 text-ink-400" aria-hidden="true" /> {gym.trainerCount} trainer(s)
                </p>
                <div className="mt-4 flex justify-end gap-1 border-t border-line pt-3">
                  <IconButton icon={Pencil} label={`Edit ${gym.name}`} size="sm" onClick={() => setEditing(gym)} />
                  <IconButton icon={Trash2} label={`Delete ${gym.name}`} size="sm" variant="danger-ghost" onClick={() => handleDelete(gym)} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?._id ? 'Edit gym' : 'Add gym'} size="lg">
        <GymForm gym={editing?._id ? editing : null} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </Modal>
    </>
  );
}
