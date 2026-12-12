import { useQuery } from '@tanstack/react-query';
import { Check, Store } from 'lucide-react';
import { useState } from 'react';
import { StatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterTabs } from '../../components/ui/FilterTabs';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate } from '../../lib/format';
import { sellerService } from '../../services/seller.service';

export default function AdminSellersPage() {
  const [tab, setTab] = useState('pending');
  const confirm = useConfirm();
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['sellers'], queryFn: sellerService.list });

  const setApproval = useApiMutation(({ id, isApproved }) => sellerService.setApproval(id, isApproved), {
    invalidate: [['sellers'], ['admin'], ['products']],
    successMessage: (seller) => (seller.isApproved ? `${seller.businessName} approved` : `${seller.businessName} suspended`),
  });

  const handleSuspend = async (seller) => {
    const ok = await confirm({
      title: `Suspend ${seller.businessName}?`,
      message: 'Their products will be hidden from the shop until you approve them again.',
      confirmLabel: 'Suspend seller',
      tone: 'danger',
    });
    if (ok) setApproval.mutate({ id: seller._id, isApproved: false });
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const pending = data.filter((s) => !s.isApproved);
  const approved = data.filter((s) => s.isApproved);
  const shown = { pending, approved, all: data }[tab];

  return (
    <>
      <PageHeader title="Sellers" description="Approve new stores and manage existing sellers." />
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
          <EmptyState icon={Store} title={tab === 'pending' ? 'No applications to review' : 'No sellers here'} />
        </Card>
      ) : (
        <Card padded={false}>
          <Table>
            <thead>
              <tr>
                <Th>Store</Th>
                <Th>Owner</Th>
                <Th align="right">Products</Th>
                <Th>Joined</Th>
                <Th>Status</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <TBody>
              {shown.map((seller) => (
                <tr key={seller._id}>
                  <Td>
                    <p className="font-medium text-fg">{seller.businessName}</p>
                    <p className="max-w-64 truncate text-xs text-muted">{seller.businessAddress}</p>
                    <p className="text-xs text-muted">{seller.businessPhone}</p>
                  </Td>
                  <Td>
                    <p className="text-fg">{seller.user?.name}</p>
                    <p className="text-xs text-muted">{seller.user?.email}</p>
                  </Td>
                  <Td align="right">
                    {seller.productCount > 0 ? (
                      <Button to={`/admin/products?seller=${seller._id}`} variant="ghost" size="sm">
                        {seller.productCount}
                      </Button>
                    ) : (
                      0
                    )}
                  </Td>
                  <Td className="whitespace-nowrap">{formatDate(seller.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={seller.isApproved ? 'approved' : 'pending'} />
                  </Td>
                  <Td align="right">
                    {seller.isApproved ? (
                      <Button variant="danger-ghost" size="sm" onClick={() => handleSuspend(seller)}>
                        Suspend
                      </Button>
                    ) : (
                      <Button size="sm" icon={Check} onClick={() => setApproval.mutate({ id: seller._id, isApproved: true })}>
                        Approve
                      </Button>
                    )}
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
