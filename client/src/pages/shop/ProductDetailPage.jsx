import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Package, RotateCcw, ShieldCheck, ShoppingCart, Store, Truck } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { ProductCard } from '../../components/products/ProductCard';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Media } from '../../components/ui/Media';
import { QuantityStepper } from '../../components/ui/QuantityStepper';
import { useAuth } from '../../context/AuthContext';
import { MAX_PER_ITEM, useCart } from '../../context/CartContext';
import { CATEGORY_LABEL, LOW_STOCK_THRESHOLD } from '../../lib/constants';
import { formatPKR } from '../../lib/format';
import { productService } from '../../services/product.service';

const PERKS = [
  { icon: Truck, text: 'Free delivery across Pakistan' },
  { icon: ShieldCheck, text: 'Pay cash on delivery' },
  { icon: RotateCcw, text: 'Cancel any time before it ships' },
];

function StockLabel({ stock }) {
  if (stock < 1) return <Badge tone="danger">Out of stock</Badge>;
  if (stock < LOW_STOCK_THRESHOLD) return <Badge tone="warning">Only {stock} left</Badge>;
  return <Badge tone="success">In stock</Badge>;
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['product', id], queryFn: () => productService.get(id) });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} className="min-h-[50vh]" />;

  const { product, related } = data;
  const canShop = !user || user.role === 'customer';
  const maxQuantity = Math.min(product.stock, MAX_PER_ITEM);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Button to="/shop" variant="ghost" size="sm" icon={ArrowLeft} className="-ml-3">
        Back to shop
      </Button>

      <div className="mt-4 grid gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-line bg-surface">
          <Media src={product.image} alt={product.name} icon={Package} tone="light" className="aspect-square w-full object-contain" iconClassName="size-24" />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="dark">{CATEGORY_LABEL[product.category]}</Badge>
            <StockLabel stock={product.stock} />
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">{product.name}</h1>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            <Store className="size-4" aria-hidden="true" /> Sold by {product.seller.businessName}
          </p>
          <p className="mt-6 text-3xl font-semibold text-fg">{formatPKR(product.price)}</p>

          <p className="mt-6 leading-relaxed whitespace-pre-line text-fg-soft">{product.description}</p>

          {canShop && product.stock > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <QuantityStepper value={quantity} max={maxQuantity} onChange={setQuantity} />
              <Button size="lg" variant="dark" icon={ShoppingCart} className="flex-1 sm:flex-none" onClick={() => addItem(product, quantity)}>
                Add to cart
              </Button>
            </div>
          )}

          <ul className="mt-8 space-y-3 rounded-2xl border border-line bg-surface p-5">
            {PERKS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-fg-soft">
                <Icon className="size-5 text-brand-400" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-semibold text-fg">You might also like</h2>
          <div className="stagger mt-6 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
