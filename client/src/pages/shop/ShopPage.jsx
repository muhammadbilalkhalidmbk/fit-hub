import { useQuery } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { Backpack, Dumbbell, LayoutGrid, Package, Pill, Search, Shirt } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ProductCard } from '../../components/products/ProductCard';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Input, Select } from '../../components/ui/FormField';
import { PageHero } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { FREE_SHIPPING_NOTE, PRODUCT_CATEGORIES } from '../../lib/constants';
import { productService } from '../../services/product.service';

const CATEGORY_ICONS = { supplement: Pill, equipment: Dumbbell, accessory: Backpack, apparel: Shirt };
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A–Z' },
];
const PAGE_SIZE = 12;

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);

  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const page = Number(searchParams.get('page')) || 1;

  const filters = { search: debouncedSearch || undefined, category: category || undefined, sort, page, limit: PAGE_SIZE };
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['products', filters],
    queryFn: () => productService.list(filters),
    placeholderData: (previous) => previous,
  });

  /** Any filter change returns to page 1. */
  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: key !== 'page' });
  };

  const categories = [{ value: '', label: 'All products' }, ...PRODUCT_CATEGORIES];

  return (
    <>
      <PageHero eyebrow="FitHub shop" title="Gear & nutrition" description={`Supplements, equipment and accessories from verified sellers. ${FREE_SHIPPING_NOTE}.`}>
        <div className="mt-8 max-w-xl">
          <Input
            aria-label="Search products"
            placeholder="Search products…"
            icon={Search}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              if (page > 1) setParam('page', '');
            }}
          />
        </div>
      </PageHero>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Category">
            {categories.map((c) => {
              const Icon = CATEGORY_ICONS[c.value] ?? LayoutGrid;
              const selected = c.value === category;
              return (
                <button
                  key={c.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setParam('category', c.value)}
                  className={clsx(
                    'inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors',
                    selected ? 'border-brand-400 bg-brand-400 text-ink-950' : 'border-line bg-surface text-fg-soft hover:border-line-strong',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {c.label}
                </button>
              );
            })}
          </div>
          <Select aria-label="Sort products" value={sort} onChange={(event) => setParam('sort', event.target.value)} options={SORT_OPTIONS} className="w-52" />
        </div>

        <div className="mt-8">
          {isLoading ? (
            <PageLoader />
          ) : isError ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : data.products.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No products found"
              description="Try a different search or category."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setSearchParams({});
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className={clsx('space-y-10 transition-opacity', isPlaceholderData && 'opacity-60')}>
              <p className="text-sm text-muted">{data.pagination.total} products</p>
              <div className="stagger grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                {data.products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
              <Pagination page={page} pages={data.pagination.pages} onChange={(next) => setParam('page', String(next))} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
