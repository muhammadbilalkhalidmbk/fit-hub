import { createContext, useContext, useEffect, useState } from 'react';
import { toast } from 'sonner';

const CartContext = createContext(null);
const STORAGE_KEY = 'fithub-cart';
export const MAX_PER_ITEM = 20;

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/**
 * Shopping cart kept in localStorage as `[{ productId, quantity, snapshot }]`.
 * The snapshot is only for instant display — the cart and checkout pages
 * refresh live prices and stock, and the server re-checks everything.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product, quantity = 1) => {
    if (product.stock < 1) {
      toast.error(`${product.name} is out of stock`);
      return;
    }
    const existing = items.find((item) => item.productId === product._id);
    const limit = Math.min(product.stock, MAX_PER_ITEM);
    const nextQuantity = Math.min((existing?.quantity ?? 0) + quantity, limit);

    if (existing && existing.quantity >= limit) {
      toast.info(`You already have the maximum available quantity of ${product.name}`);
      return;
    }

    const snapshot = {
      name: product.name,
      price: product.price,
      image: product.image,
      stock: product.stock,
      sellerName: product.seller?.businessName ?? '',
    };

    setItems((current) =>
      existing
        ? current.map((item) => (item.productId === product._id ? { ...item, quantity: nextQuantity, snapshot } : item))
        : [...current, { productId: product._id, quantity: nextQuantity, snapshot }],
    );
    toast.success(`${product.name} added to cart`);
  };

  const updateQuantity = (productId, quantity) =>
    setItems((current) =>
      current.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.max(1, Math.min(quantity, MAX_PER_ITEM)) } : item,
      ),
    );

  const removeItem = (productId) => setItems((current) => current.filter((item) => item.productId !== productId));

  const clear = () => setItems([]);

  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider value={{ items, count, addItem, updateQuantity, removeItem, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
}
