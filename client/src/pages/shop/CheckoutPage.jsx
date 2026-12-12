import { useQuery } from '@tanstack/react-query';
import { Banknote, Check, Lock, Ticket, X } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { OrderItemRow } from '../../components/orders/OrderItemRow';
import { OrderSummary } from '../../components/orders/OrderSummary';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { PageLoader } from '../../components/ui/Feedback';
import { Input, Textarea } from '../../components/ui/FormField';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useCartDetails } from '../../hooks/useCartDetails';
import { useForm } from '../../hooks/useForm';
import { getErrorMessage, getFieldErrors } from '../../lib/api';
import { orderService } from '../../services/order.service';
import { couponService } from '../../services/coupon.service';

/** Coupon box: re-validates automatically whenever the subtotal changes. */
function useCoupon(subtotal) {
  const [code, setCode] = useState('');
  const query = useQuery({
    queryKey: ['coupon', code, subtotal],
    queryFn: () => couponService.validate(code, subtotal),
    enabled: Boolean(code) && subtotal > 0,
    retry: false,
  });
  return {
    code,
    apply: setCode,
    remove: () => setCode(''),
    discount: query.data?.discount ?? 0,
    isChecking: query.isFetching,
    error: query.isError ? getErrorMessage(query.error) : '',
    isValid: query.isSuccess,
  };
}

function CouponBox({ coupon }) {
  const [input, setInput] = useState('');

  if (coupon.isValid) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
        <p className="flex items-center gap-2 text-sm text-emerald-300">
          <Check className="size-4" aria-hidden="true" />
          <span className="font-mono font-semibold">{coupon.code}</span> applied
        </p>
        <button type="button" onClick={coupon.remove} className="flex size-9 items-center justify-center rounded-lg text-emerald-300 hover:bg-emerald-500/10" aria-label="Remove coupon">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2">
      <Input
        aria-label="Coupon code"
        placeholder="Coupon code"
        icon={Ticket}
        value={input}
        onChange={(event) => setInput(event.target.value.toUpperCase())}
        error={coupon.error}
        className="flex-1"
        inputClassName="uppercase"
      />
      <Button variant="secondary" onClick={() => coupon.apply(input.trim())} disabled={!input.trim()} loading={coupon.isChecking}>
        Apply
      </Button>
    </div>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, clear } = useCart();
  const { lines, subtotal, hasProblems, isLoading } = useCartDetails();
  const coupon = useCoupon(subtotal);

  const form = useForm({ fullName: user.name, phone: user.phone ?? '', address: '', city: '' });

  const placeOrder = useApiMutation(orderService.create, {
    invalidate: [['orders'], ['products'], ['product']],
    successMessage: 'Order placed! Pay in cash when it arrives.',
    onSuccess: (order) => {
      clear();
      navigate(`/account/orders?placed=${order._id}`);
    },
  });

  if (items.length === 0 && !placeOrder.isSuccess) return <Navigate to="/cart" replace />;
  if (isLoading) return <PageLoader label="Checking prices and stock…" />;
  if (hasProblems) return <Navigate to="/cart" replace />;

  const handleSubmit = (event) => {
    event.preventDefault();
    placeOrder.mutate(
      {
        items: items.map(({ productId, quantity }) => ({ product: productId, quantity })),
        couponCode: coupon.isValid ? coupon.code : undefined,
        shippingAddress: form.values,
      },
      {
        onError: (error) => {
          // Field errors come back as "shippingAddress.city" etc.
          const errors = Object.fromEntries(
            Object.entries(getFieldErrors(error)).map(([key, message]) => [key.replace('shippingAddress.', ''), message]),
          );
          form.setErrors(errors);
        },
      },
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-fg">Checkout</h1>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <Card title="Delivery details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" required autoComplete="name" {...form.register('fullName')} />
              <Input label="Phone" type="tel" required autoComplete="tel" {...form.register('phone')} />
              <Textarea label="Address" required rows={2} autoComplete="street-address" className="sm:col-span-2" placeholder="House, street, area" {...form.register('address')} />
              <Input label="City" required autoComplete="address-level2" {...form.register('city')} />
            </div>
          </Card>

          <Card title="Payment">
            <div className="flex items-center gap-4 rounded-xl border-2 border-brand-400 bg-brand-400/5 p-4">
              <Banknote className="size-6 text-fg-soft" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-medium text-fg">Cash on delivery</p>
                <p className="text-sm text-muted">Pay the courier when your order arrives.</p>
              </div>
              <span className="flex size-6 items-center justify-center rounded-full bg-brand-400 text-ink-950">
                <Check className="size-4" aria-hidden="true" />
              </span>
            </div>
          </Card>

          <Card title={`Items (${lines.length})`}>
            <ul className="-my-3 divide-y divide-line">
              {lines.map((line) => (
                <OrderItemRow key={line.productId} item={{ ...line, _id: line.productId }} showStatus={false} />
              ))}
            </ul>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <CouponBox coupon={coupon} />
          <OrderSummary subtotal={subtotal} discount={coupon.isValid ? coupon.discount : 0} couponCode={coupon.isValid ? coupon.code : ''}>
            <Button type="submit" size="lg" className="w-full" loading={placeOrder.isPending} icon={Lock}>
              Place order
            </Button>
            <p className="mt-3 text-center text-xs text-muted">Stock and prices are confirmed when you place the order.</p>
          </OrderSummary>
        </aside>
      </form>
    </div>
  );
}
