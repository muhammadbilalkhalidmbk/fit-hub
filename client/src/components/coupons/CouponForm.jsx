import { Ticket } from 'lucide-react';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { formatPKR, toDateTimeLocal } from '../../lib/format';
import { couponService } from '../../services/coupon.service';
import { Button } from '../ui/Button';
import { Input, Toggle } from '../ui/FormField';

/** Live preview of how the coupon will read to customers. */
function CouponPreview({ values }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border-2 border-dashed border-brand-500 bg-brand-400/10 p-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-400/10 text-brand-400">
        <Ticket className="size-6" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="font-mono text-lg font-bold tracking-wider text-fg">{values.code.toUpperCase() || 'CODE'}</p>
        <p className="text-sm text-fg-soft">
          {values.discountPercentage || '0'}% off
          {values.maxDiscountAmount ? ` (up to ${formatPKR(values.maxDiscountAmount)})` : ''}
          {Number(values.minOrderAmount) > 0 ? ` on orders over ${formatPKR(values.minOrderAmount)}` : ''}
        </p>
      </div>
    </div>
  );
}

export function CouponForm({ coupon, onSaved, onCancel }) {
  const isEdit = Boolean(coupon);
  const form = useForm({
    code: coupon?.code ?? '',
    discountPercentage: coupon?.discountPercentage ?? '',
    minOrderAmount: coupon?.minOrderAmount ?? '',
    maxDiscountAmount: coupon?.maxDiscountAmount ?? '',
    usageLimit: coupon?.usageLimit ?? '',
    validUntil: coupon?.validUntil ? toDateTimeLocal(coupon.validUntil).slice(0, 10) : '',
    isActive: coupon?.isActive ?? true,
  });

  const save = useApiMutation((values) => (isEdit ? couponService.update(coupon._id, values) : couponService.create(values)), {
    form,
    invalidate: [['coupons']],
    successMessage: isEdit ? 'Coupon updated' : 'Coupon created',
    onSuccess: onSaved,
  });

  const handleSubmit = (event) => {
    event.preventDefault();
    const { validUntil } = form.values;
    save.mutate({
      ...form.values,
      // Valid until the end of the chosen day (local time).
      validUntil: validUntil ? new Date(`${validUntil}T23:59:59`).toISOString() : '',
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <CouponPreview values={form.values} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Code" required placeholder="e.g. SUMMER15" inputClassName="uppercase" {...form.register('code')} />
        <Input label="Discount (%)" type="number" min="1" max="100" required {...form.register('discountPercentage')} />
        <Input label="Minimum order (PKR)" type="number" min="0" placeholder="0" {...form.register('minOrderAmount')} />
        <Input label="Maximum discount (PKR)" type="number" min="1" hint="Leave empty for no cap" {...form.register('maxDiscountAmount')} />
        <Input label="Usage limit" type="number" min="1" hint="Leave empty for unlimited" {...form.register('usageLimit')} />
        <Input label="Valid until" type="date" hint="Leave empty for no expiry" {...form.register('validUntil')} />
      </div>
      <Toggle label="Active" checked={form.values.isActive} onChange={(value) => form.setValue('isActive', value)} />
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="dark" loading={save.isPending}>
          {isEdit ? 'Save changes' : 'Create coupon'}
        </Button>
      </div>
    </form>
  );
}
