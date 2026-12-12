import { CircleAlert, Package, ShoppingCart, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { OrderSummary } from '../../components/orders/OrderSummary';
import { Button, IconButton } from '../../components/ui/Button';
import { EmptyState, PageLoader } from '../../components/ui/Feedback';
import { Media } from '../../components/ui/Media';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { useAuth } from '../../context/AuthContext';
import { MAX_PER_ITEM, useCart } from '../../context/CartContext';
import { useCartDetails } from '../../hooks/useCartDetails';
import { formatPKR } from '../../lib/format';

function CartLine({ line }) {
  const { updateQuantity, removeItem } = useCart();
  return (
    <li className="flex gap-4 py-5">
      <Link to={`/shop/${line.productId}`} className="shrink-0">
        <Media src={line.image} alt={line.name} icon={Package} tone="light" className="size-24 rounded-xl border border-line" iconClassName="size-8" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/shop/${line.productId}`} className="font-semibold text-fg hover:text-brand-400">
              {line.name}
            </Link>
            <p className="text-sm text-muted">{line.sellerName}</p>
          </div>
          <p className="shrink-0 font-semibold text-fg">{formatPKR(line.lineTotal)}</p>
        </div>

        {line.unavailable && (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-red-400">
            <CircleAlert className="size-4" aria-hidden="true" /> No longer available — please remove it.
          </p>
        )}
        {line.tooMany && (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-amber-300">
            <CircleAlert className="size-4" aria-hidden="true" />
            {line.stock > 0 ? `Only ${line.stock} in stock — reduce the quantity.` : 'Out of stock — please remove it.'}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <div className="flex items-center gap-3">
            {!line.unavailable && line.stock > 0 && (
              <QuantityStepper
                value={line.quantity}
                max={Math.min(line.stock, MAX_PER_ITEM)}
                onChange={(quantity) => updateQuantity(line.productId, quantity)}
              />
            )}
            <span className="hidden text-sm text-muted sm:inline">{formatPKR(line.price)} each</span>
          </div>
          <IconButton icon={Trash2} label={`Remove ${line.name}`} variant="danger-ghost" size="sm" onClick={() => removeItem(line.productId)} />
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const { user } = useAuth();
  const { items } = useCart();
  const { lines, subtotal, hasProblems, isLoading } = useCartDetails();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Browse supplements, equipment and accessories from verified sellers."
          action={<Button to="/shop">Start shopping</Button>}
        />
      </div>
    );
  }

  const checkoutTarget = user ? '/checkout' : '/login?redirect=/checkout';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-fg">Shopping cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <section className="rounded-2xl border border-line bg-surface px-5 shadow-sm sm:px-6" aria-label="Cart items">
          {isLoading ? (
            <PageLoader className="min-h-60" label="Checking prices and stock…" />
          ) : (
            <ul className="divide-y divide-line">
              {lines.map((line) => (
                <CartLine key={line.productId} line={line} />
              ))}
            </ul>
          )}
        </section>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <OrderSummary subtotal={subtotal}>
            {hasProblems && (
              <p className="mb-4 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-300">Fix the highlighted items to continue.</p>
            )}
            <Button to={hasProblems || isLoading ? undefined : checkoutTarget} disabled={hasProblems || isLoading} size="lg" className="w-full">
              {user ? 'Proceed to checkout' : 'Log in to checkout'}
            </Button>
            <Button to="/shop" variant="ghost" className="mt-2 w-full">
              Continue shopping
            </Button>
          </OrderSummary>
        </aside>
      </div>
    </div>
  );
}
