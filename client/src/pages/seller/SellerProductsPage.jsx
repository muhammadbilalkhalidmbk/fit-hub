import { useQuery } from '@tanstack/react-query';
import { Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ProductForm } from '../../components/products/ProductForm';
import { Badge, StatusBadge } from '../../components/ui/Badge';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/FormField';
import { Media } from '../../components/ui/Media';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { CATEGORY_LABEL, LOW_STOCK_THRESHOLD } from '../../lib/constants';
import { formatPKR } from '../../lib/format';
import { productService } from '../../services/product.service';

export default function SellerProductsPage() {
  const { profile } = useAuth();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null); // null = closed, {} = new, product = edit
  const [search, setSearch] = useState('');
  const { data = [], isLoading, isError, error, refetch } = useQuery({ queryKey: ['products', 'mine'], queryFn: productService.mine });

  const remove = useApiMutation(productService.remove, { invalidate: [['products'], ['seller']], successMessage: 'Product deleted' });

  const handleDelete = async (product) => {
    const ok = await confirm({
      title: `Delete "${product.name}"?`,
      message: 'This removes it from your store permanently. Existing orders are not affected. To hide it temporarily, edit it and turn off "Visible in shop".',
      confirmLabel: 'Delete product',
      tone: 'danger',
    });
    if (ok) remove.mutate(product._id);
  };

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const approved = profile?.isApproved;
  const term = search.trim().toLowerCase();
  const products = term ? data.filter((p) => p.name.toLowerCase().includes(term)) : data;

  return (
    <>
      <PageHeader
        title="Products"
        description={approved ? 'Add, edit and manage stock for your listings.' : 'You can add products once your store is approved.'}
        actions={
          <Button icon={Plus} onClick={() => setEditing({})} disabled={!approved}>
            Add product
          </Button>
        }
      />

      {data.length === 0 ? (
        <Card>
          <EmptyState
            icon={Package}
            title="No products yet"
            description="Add your first product to start selling on FitHub."
            action={approved && <Button icon={Plus} onClick={() => setEditing({})}>Add product</Button>}
          />
        </Card>
      ) : (
        <Card
          padded={false}
          title={`${data.length} products`}
          actions={<Input aria-label="Search products" placeholder="Search…" icon={Search} value={search} onChange={(e) => setSearch(e.target.value)} className="w-56" />}
        >
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th align="right">Price</Th>
                <Th align="right">Stock</Th>
                <Th>Status</Th>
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
                  <Td align="right">{formatPKR(product.price)}</Td>
                  <Td align="right">
                    {product.stock < LOW_STOCK_THRESHOLD ? (
                      <Badge tone={product.stock === 0 ? 'danger' : 'warning'}>{product.stock}</Badge>
                    ) : (
                      product.stock
                    )}
                  </Td>
                  <Td>
                    <StatusBadge status={product.isActive ? 'active' : 'hidden'} />
                  </Td>
                  <Td align="right">
                    <div className="flex justify-end gap-1">
                      <IconButton icon={Pencil} label={`Edit ${product.name}`} size="sm" onClick={() => setEditing(product)} />
                      <IconButton icon={Trash2} label={`Delete ${product.name}`} size="sm" variant="danger-ghost" onClick={() => handleDelete(product)} />
                    </div>
                  </Td>
                </tr>
              ))}
            </TBody>
          </Table>
        </Card>
      )}

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing?._id ? 'Edit product' : 'Add product'} size="lg">
        <ProductForm product={editing?._id ? editing : null} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </Modal>
    </>
  );
}
