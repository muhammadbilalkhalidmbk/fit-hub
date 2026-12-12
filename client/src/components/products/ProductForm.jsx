import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { PRODUCT_CATEGORIES } from '../../lib/constants';
import { productService } from '../../services/product.service';
import { Button } from '../ui/Button';
import { Input, Select, Textarea, Toggle } from '../ui/FormField';
import { ImageUpload } from '../ui/ImageUpload';

/** Create a product, or edit `product` when given. Calls `onSaved` on success. */
export function ProductForm({ product, onSaved, onCancel }) {
  const isEdit = Boolean(product);
  const form = useForm({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product?.price ?? '',
    category: product?.category ?? '',
    stock: product?.stock ?? '',
    isActive: product?.isActive ?? true,
    image: null,
  });

  const save = useApiMutation(
    (values) => (isEdit ? productService.update(product._id, values) : productService.create(values)),
    {
      form,
      invalidate: [['products'], ['seller']],
      successMessage: isEdit ? 'Product updated' : 'Product added to your store',
      onSuccess: onSaved,
    },
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(form.values);
      }}
      className="space-y-4"
    >
      <ImageUpload label="Product photo" currentUrl={product?.image} onChange={(file) => form.setValue('image', file)} />
      <Input label="Product name" required {...form.register('name')} />
      <Textarea label="Description" required rows={4} {...form.register('description')} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Input label="Price (PKR)" type="number" min="1" required {...form.register('price')} />
        <Input label="Stock" type="number" min="0" required {...form.register('stock')} />
        <Select label="Category" required placeholder="Choose…" options={PRODUCT_CATEGORIES} {...form.register('category')} />
      </div>
      <Toggle
        label="Visible in shop"
        description="Hidden products stay in your list but customers can't see them."
        checked={form.values.isActive}
        onChange={(value) => form.setValue('isActive', value)}
      />
      <div className="flex justify-end gap-3 pt-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="dark" loading={save.isPending}>
          {isEdit ? 'Save changes' : 'Add product'}
        </Button>
      </div>
    </form>
  );
}
