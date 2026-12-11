import { Coupon } from '../models/Coupon.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { visibleSellerIds } from '../utils/visibility.js';
import { calculateOrderTotals } from './pricing.js';

/** Combines duplicate cart lines: [{product, quantity}] -> Map(productId -> quantity). */
function mergeQuantities(items) {
  const quantities = new Map();
  for (const { product, quantity } of items) {
    quantities.set(product, (quantities.get(product) ?? 0) + quantity);
  }
  return quantities;
}

/** Puts stock back for the given order items (used on cancellation / rollback). */
export async function restock(items) {
  await Promise.all(
    items.map((item) => Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })),
  );
}

/** Gives one use of a coupon back (an order was cancelled or could not be completed). */
export async function releaseCoupon(match) {
  await Coupon.updateOne(match, { $inc: { usedCount: -1 } });
}

/**
 * After items were cancelled: put their stock back and, if nothing is left of the
 * order, give the coupon use back. Shared by customer and seller/admin cancellations.
 */
export async function settleCancellation(order, cancelledItems) {
  await restock(cancelledItems);
  if (order.status === 'cancelled' && order.couponCode) {
    await releaseCoupon({ code: order.couponCode });
  }
}

/** Loads the cart's products, insisting that every one is still on sale from a visible seller. */
async function loadOrderableProducts(quantities) {
  const products = await Product.find({
    _id: { $in: [...quantities.keys()] },
    isActive: true,
    seller: { $in: await visibleSellerIds() },
  });
  if (products.length !== quantities.size) {
    throw ApiError.badRequest('Some items in your cart are no longer available. Please review your cart.');
  }
  return products;
}

/** Turns products into order lines (price copied in), checking stock for each. */
function buildLines(products, quantities) {
  return products.map((product) => {
    const quantity = quantities.get(String(product._id));
    if (product.stock < quantity) {
      throw ApiError.badRequest(
        product.stock === 0 ? `"${product.name}" is out of stock` : `Only ${product.stock} left of "${product.name}"`,
      );
    }
    return { product: product._id, seller: product.seller, name: product.name, image: product.image, price: product.price, quantity };
  });
}

async function findCoupon(code) {
  const coupon = await Coupon.findOne({ code });
  if (!coupon) throw ApiError.badRequest('Invalid coupon code');
  return coupon;
}

/** Atomically takes stock line by line; `reserved` records what was taken so it can be rolled back. */
async function reserveStock(lines, reserved) {
  for (const line of lines) {
    const result = await Product.updateOne(
      { _id: line.product, stock: { $gte: line.quantity } },
      { $inc: { stock: -line.quantity } },
    );
    if (result.modifiedCount === 0) {
      throw ApiError.conflict(`"${line.name}" just sold out. Please update your cart.`);
    }
    reserved.push(line);
  }
}

/** Counts one use of the coupon, but only while it is still under its usage limit. */
async function reserveCouponUse(coupon) {
  const result = await Coupon.updateOne(
    { _id: coupon._id, $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
    { $inc: { usedCount: 1 } },
  );
  if (result.modifiedCount === 0) throw ApiError.badRequest('This coupon has reached its usage limit');
}

/**
 * Places an order. Prices and stock always come from the database (never the
 * client). Stock is reserved with atomic conditional updates and rolled back
 * if any later step fails, so stock can never go negative.
 */
export async function placeOrder(userId, { items, couponCode, shippingAddress }) {
  const quantities = mergeQuantities(items);
  const lines = buildLines(await loadOrderableProducts(quantities), quantities);
  const coupon = couponCode ? await findCoupon(couponCode) : null;
  const { subtotal, discount, total } = calculateOrderTotals(lines, coupon);

  const reserved = [];
  let couponReserved = false;
  try {
    await reserveStock(lines, reserved);
    if (coupon) {
      await reserveCouponUse(coupon);
      couponReserved = true;
    }
    return await Order.create({
      user: userId,
      items: lines,
      subtotal,
      discount,
      total,
      couponCode: coupon?.code ?? '',
      shippingAddress,
    });
  } catch (err) {
    await restock(reserved);
    if (couponReserved) await releaseCoupon({ _id: coupon._id });
    throw err;
  }
}
