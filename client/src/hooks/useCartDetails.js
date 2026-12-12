import { useQueries } from '@tanstack/react-query';
import { useCart } from '../context/CartContext';
import { productService } from '../services/product.service';

/**
 * Cart lines enriched with live product data (current price & stock).
 * A line is `unavailable` if the product was removed or hidden,
 * and `tooMany` if the requested quantity exceeds current stock.
 */
export function useCartDetails() {
  const { items } = useCart();

  const results = useQueries({
    queries: items.map((item) => ({
      queryKey: ['product', item.productId],
      queryFn: () => productService.get(item.productId),
      retry: false,
      staleTime: 30_000,
    })),
  });

  const lines = items.map((item, index) => {
    const result = results[index];
    const product = result?.data?.product;
    const unavailable = result?.isError || (product && !product.isActive);
    const price = product?.price ?? item.snapshot.price;
    const stock = product?.stock ?? item.snapshot.stock;

    return {
      ...item,
      name: product?.name ?? item.snapshot.name,
      image: product?.image ?? item.snapshot.image,
      sellerName: product?.seller?.businessName ?? item.snapshot.sellerName,
      price,
      stock,
      unavailable,
      tooMany: !unavailable && item.quantity > stock,
      lineTotal: price * item.quantity,
    };
  });

  const purchasable = lines.filter((line) => !line.unavailable && !line.tooMany);

  return {
    lines,
    isLoading: results.some((r) => r.isLoading),
    hasProblems: purchasable.length !== lines.length,
    subtotal: purchasable.reduce((sum, line) => sum + line.lineTotal, 0),
  };
}
