import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { CouponForm } from '../../components/coupons/CouponForm';
import { StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Toggle } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatCard, StatGrid } from '../../components/ui/StatCard';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate, formatPKR } from '../../lib/format';
import { couponService } from '../../services/coupon.service';

/** active / expired / used up / inactive */
function couponStatus(coupon) {
  if (!coupon.isActive) return 'inactive';
  if (coupon.validUntil && new Date(coupon.validUntil) < Date.now()) return 'expired';
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return 'expired';
  return 'active';
}

export default function AdminCouponsPage() {
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null);
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['coupons'], queryFn: couponService.list });

  const toggle = useApiMutation((coupon) => couponService.update(coupon._id, { isActive: !coupon.isActive }), {
    invalidate: [['coupons']],
    successMessage: (coupon) => `${coupon.code} ${coupon.isActive ? 'activated' : 'deactivated'}`,
  });
  const remove = useApiMutation(couponService.remove, { invalidate: [['coupons']], successMessage: 'Coupon deleted' });

  const handleDelete = async (coupon) => {
    if (await confirm({ title: `Delete ${coupon.code}?`, message: 'Customers will no longer be able to use it.', confirmLabel: 'Delete coupon', tone: 'danger' })) {
      remove.mutate(coupon._id);
    }
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const totalUses = data.reduce((sum, c) => sum + c.usedCount, 0);
  const avgDiscount = data.length ? data.reduce((sum, c) => sum + c.discountPercentage, 0) / data.length : 0;

  return (
    <>
      <PageHeader
        title="Coupons"
        description="Discount codes customers can apply at checkout."
        actions={
          <Button icon={Plus} onClick={() => setEditing({})}>
            New coupon
          </Button>
        }
      />

      <StatGrid className="mb-6">
        <StatCard label="Coupons" value={data.length} />
        <StatCard label="Currently usable" value={data.filter((c) => couponStatus(c) === 'active').length} />
        <StatCard label="Times used" value={totalUses} />
        <StatCard label="Average discount" value={`${avgDiscount.toFixed(1)}%`} />
      </StatGrid>

      <Card padded={false}>
        {data.length === 0 ? (
          <EmptyState icon={Ticket} title="No coupons yet" action={<Button icon={Plus} onClick={() => setEditing({})}>Create a coupon</Button>} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Code</Th>
                <Th>Discount</Th>
                <Th align="right">Min. order</Th>
                <Th align="right">Used</Th>
                <Th>Valid until</Th>
                <Th>Status</Th>
                <Th>Active</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <TBody>
              {data.map((coupon) => (
                <tr key={coupon._id}>
                  <Td className="font-mono font-semibold text-fg">{coupon.code}</Td>
                  <Td className="whitespace-nowrap">
                    {coupon.discountPercentage}%
                    {coupon.maxDiscountAmount && <span className="block text-xs text-muted">max {formatPKR(coupon.maxDiscountAmount)}</span>}
                  </Td>
                  <Td align="right" className="whitespace-nowrap">
                    {coupon.minOrderAmount ? formatPKR(coupon.minOrderAmount) : '—'}
                  </Td>
                  <Td align="right" className="whitespace-nowrap">
                    {coupon.usedCount}
                    {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ''}
                  </Td>
                  <Td className="whitespace-nowrap">{coupon.validUntil ? formatDate(coupon.validUntil) : 'No expiry'}</Td>
                  <Td>
                    <StatusBadge status={couponStatus(coupon)} />
                  </Td>
                  <Td>
                    <Toggle label={<span className="sr-only">Toggle {coupon.code}</span>} checked={coupon.isActive} onChange={() => toggle.mutate(coupon)} />
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-1">
                      <IconButton icon={Pencil} label={`Edit ${coupon.code}`} size="sm" onClick={() => setEditing(coupon)} />
                      <IconButton icon={Trash2} label={`Delete ${coupon.code}`} size="sm" variant="danger-ghost" onClick={() => handleDelete(coupon)} />
                    </div>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?._id ? `Edit ${editing.code}` : 'New coupon'} size="lg">
        <CouponForm coupon={editing?._id ? editing : null} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </Modal>
    </>
  );
}
