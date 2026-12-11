import { requires } from '../utils/contracts.js';

/**
 * Works out subtotal, discount and total for a list of order lines.
 * @param {{price: number, quantity: number}[]} lines
 * @param {import('../models/Coupon.js').Coupon | null} coupon
 */
export function calculateOrderTotals(lines, coupon = null) {
  requires(lines.length > 0, 'an order needs at least one line');
  lines.forEach((l) => {
    requires(l.quantity >= 1, 'quantity must be at least 1');
    requires(l.price >= 0, 'price cannot be negative');
  });

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  let discount = 0;
  if (coupon) {
    coupon.assertUsable(subtotal);
    discount = coupon.calculateDiscount(subtotal);
  }
  return { subtotal, discount, total: subtotal - discount };
}
