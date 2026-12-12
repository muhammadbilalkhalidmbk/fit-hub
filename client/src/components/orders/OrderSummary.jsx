import { formatPKR } from '../../lib/format';

/** Subtotal / discount / delivery / total breakdown used by cart and checkout. */
export function OrderSummary({ subtotal, discount = 0, couponCode, children }) {
  const total = Math.max(0, subtotal - discount);
  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-fg">Order summary</h2>
      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-fg-soft">Subtotal</dt>
          <dd className="font-medium text-fg">{formatPKR(subtotal)}</dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <dt className="text-fg-soft">Discount {couponCode && <span className="font-mono text-xs">({couponCode})</span>}</dt>
            <dd className="font-medium text-emerald-300">−{formatPKR(discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-fg-soft">Delivery</dt>
          <dd className="font-medium text-emerald-300">Free</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-base">
          <dt className="font-semibold text-fg">Total</dt>
          <dd className="font-semibold text-fg">{formatPKR(total)}</dd>
        </div>
      </dl>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
