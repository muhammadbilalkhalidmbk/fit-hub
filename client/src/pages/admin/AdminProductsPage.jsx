import { useQuery } from '@tanstack/react-query';
import { Eye, EyeOff, Package, Pencil, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ProductForm } from '../../components/products/ProductForm';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormField';
import { Media } from '../../components/ui/Media';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { CATEGORY_LABEL, LOW_STOCK_THRESHOLD } from '../../lib/constants';
import { formatPKR } from '../../lib/format';
import { productService } from '../../services/product.service';

export default function AdminProductsPage() {
  const confirm = useConfirm();
  const [searchParams, setSearchParams] = useSearchParams();
  const seller = searchParams.get('seller') ?? undefined;
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const debouncedSearch = useDebouncedValue(search);

  const params = { scope: 'all', seller, search: debouncedSearch || undefined, page, limit: 20 };
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['products', 'admin', params],
    queryFn: () => productService.list(params),
    placeholderData: (previous) => previous,
  });

  const toggle = useApiMutation((product) => productService.update(product._id, { isActive: !product.isActive }), {
    invalidate: [['products']],
    successMessage: (product) => `${product.name} is now ${product.isActive ? 'visible' : 'hidden'}`,
  });
  const remove = useApiMutation(productService.remove, { invalidate: [['products'], ['admin']], successMessage: 'Product deleted' });

  const handleDelete = async (product) => {
    const ok = await confirm({
      title: `Delete "${product.name}"?`,
      message: 'The product is removed permanently. Past orders keep their copy of the details.',
      confirmLabel: 'Delete product',
      tone: 'danger',
    });
    if (ok) remove.mutate(product._id);
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const { products, pagination } = data;

  return (
    <>
      <PageHeader title="Products" description="Moderate every product listed by sellers." />

      {seller && products[0] && (
        <div className="mb-4 flex items-center gap-2 text-sm text-fg-soft">
          Showing products from <span className="font-semibold text-fg">{products[0].seller?.businessName}</span>
          <Button variant="ghost" size="sm" icon={X} onClick={() => setSearchParams({})}>
            Clear
          </Button>
        </div>
      )}

      <Card
        padded={false}
        title={`${pagination.total} products`}
        actions={
          <Input
            aria-label="Search products"
            placeholder="Search…"
            icon={Search}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-56"
          />
        }
      >
        {products.length === 0 ? (
          <EmptyState icon={Package} title="No products found" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Seller</Th>
                <Th align="right">Price</Th>
                <Th align="right">Stock</Th>
                <Th>Visibility</Th>
                <Th align="right">
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <TBody>
              {products.map((product) => (
                <tr key={product._id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Media src={product.image} alt="" icon={Package} tone="light" className="size-11 shrink-0 rounded-lg" iconClassName="size-5" />
                      <div className="min-w-0">
                        <p className="max-w-64 truncate font-medium text-fg">{product.name}</p>
                        <p className="text-xs text-muted">{CATEGORY_LABEL[product.category]}</p>
                      </div>
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap">
                    {product.seller?.businessName}
                    {product.seller && !product.seller.isApproved && (
                      <Badge tone="warning" className="ml-2">
                        Seller not approved
                      </Badge>
                    )}
                  </Td>
                  <Td align="right" className="whitespace-nowrap">
                    {formatPKR(product.price)}
                  </Td>
                  <Td align="right">
                    {product.stock < LOW_STOCK_THRESHOLD ? <Badge tone={product.stock === 0 ? 'danger' : 'warning'}>{product.stock}</Badge> : product.stock}
                  </Td>
                  <Td>
                    <StatusBadge status={product.isActive ? 'active' : 'hidden'} />
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-1">
                      <IconButton
                        icon={product.isActive ? EyeOff : Eye}
                        label={product.isActive ? `Hide ${product.name}` : `Show ${product.name}`}
                        size="sm"
                        onClick={() => toggle.mutate(product)}
                      />
                      <IconButton icon={Pencil} label={`Edit ${product.name}`} size="sm" onClick={() => setEditing(product)} />
                      <IconButton icon={Trash2} label={`Delete ${product.name}`} size="sm" variant="danger-ghost" onClick={() => handleDelete(product)} />
                    </div>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      <div className="mt-6">
        <Pagination page={page} pages={pagination.pages} onChange={setPage} />
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit product" size="lg">
        {editing && <ProductForm product={editing} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
