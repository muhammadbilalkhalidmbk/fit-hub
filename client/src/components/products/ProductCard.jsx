import { Package, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { CATEGORY_LABEL, LOW_STOCK_THRESHOLD } from '../../lib/constants';
import { formatPKR } from '../../lib/format';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Media } from '../ui/Media';

export function ProductCard({ product }) {
  const { user } = useAuth();
  const { addItem } = useCart();
  const canShop = !user || user.role === 'customer';
  const outOfStock = product.stock < 1;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm card-hover">
      <Link to={`/shop/${product._id}`} className="relative block overflow-hidden bg-surface">
        <Media src={product.image} alt={product.name} icon={Package} tone="light" className="aspect-square w-full transition-transform duration-500 group-hover:scale-105" iconClassName="size-14" />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <Badge tone="dark">{CATEGORY_LABEL[product.category]}</Badge>
          {outOfStock ? (
            <Badge tone="danger" className="bg-ink-950/85!">Out of stock</Badge>
          ) : (
            product.stock < LOW_STOCK_THRESHOLD && <Badge tone="warning" className="bg-ink-950/85!">Only {product.stock} left</Badge>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium text-muted">{product.seller?.businessName}</p>
        <h3 className="mt-0.5 line-clamp-2 font-semibold text-fg">
          <Link to={`/shop/${product._id}`} className="transition-colors hover:text-brand-400">
            {product.name}
          </Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-lg font-semibold text-fg">{formatPKR(product.price)}</span>
          {canShop && (
            <Button
              size="sm"
              variant={outOfStock ? 'secondary' : 'dark'}
              icon={ShoppingCart}
              disabled={outOfStock}
              onClick={() => addItem(product)}
              aria-label={`Add ${product.name} to cart`}
            >
              Add
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
