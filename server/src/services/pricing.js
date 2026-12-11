import { ensures, requires } from '../utils/contracts.js';

const lineTotal = (line) => line.price * line.quantity;

function assertValidLines(lines) {
  requires(lines.length > 0, 'an order needs at least one line');
  lines.forEach((line) => {
    requires(line.quantity >= 1, 'quantity must be at least 1');
    requires(line.price >= 0, 'price cannot be negative');
  });
}

/**
 * Works out subtotal, discount and total for a list of order lines.
 *
 * Preconditions : at least one line; every quantity >= 1; every price >= 0.
 * Postconditions: 0 <= discount <= subtotal and total === subtotal - discount.
 *
 * @param {{price: number, quantity: number}[]} lines
 * @param {import('../models/Coupon.js').Coupon | null} coupon
 * @returns {{subtotal: number, discount: number, total: number}}
 */
export function calculateOrderTotals(lines, coupon = null) {
  assertValidLines(lines);

  const subtotal = lines.reduce((sum, line) => sum + lineTotal(line), 0);
  let discount = 0;
  if (coupon) {
    coupon.assertUsable(subtotal);
    discount = coupon.calculateDiscount(subtotal);
  }

  const total = subtotal - discount;
  ensures(discount >= 0 && discount <= subtotal, 'discount must be between 0 and the subtotal');
  ensures(total === subtotal - discount && total >= 0, 'total must equal subtotal minus discount');
  return { subtotal, discount, total };
}
