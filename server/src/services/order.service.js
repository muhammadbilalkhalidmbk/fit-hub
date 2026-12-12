import { Coupon } from '../models/Coupon.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { visibleSellerIds } from '../utils/visibility.js';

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

/**
 * Places an order. Prices and stock always come from the database (never the
 * client). Stock is reserved with atomic conditional updates and rolled back
 * if any later step fails, so stock can never go negative.
 */
export async function placeOrder(userId, { items, couponCode, shippingAddress }) {
  const quantities = mergeQuantities(items);
  const products = await Product.find({
    _id: { $in: [...quantities.keys()] },
    isActive: true,
    seller: { $in: await visibleSellerIds() },
  });

  if (products.length !== quantities.size) {
    throw ApiError.badRequest('Some items in your cart are no longer available. Please review your cart.');
  }

  const lines = products.map((product) => {
    const quantity = quantities.get(String(product._id));
    if (product.stock < quantity) {
      throw ApiError.badRequest(
        product.stock === 0
          ? `"${product.name}" is out of stock`
          : `Only ${product.stock} left of "${product.name}"`,
      );
    }
    return {
      product: product._id,
      seller: product.seller,
      name: product.name,
      image: product.image,
      price: product.price,
      quantity,
    };
  });

  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);

  let coupon = null;
  let discount = 0;
  if (couponCode) {
    coupon = await Coupon.findOne({ code: couponCode });
    if (!coupon) throw ApiError.badRequest('Invalid coupon code');
    coupon.assertUsable(subtotal);
    discount = coupon.calculateDiscount(subtotal);
  }

  const reserved = [];
  let couponReserved = false;
  try {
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

    if (coupon) {
      const result = await Coupon.updateOne(
        { _id: coupon._id, $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
        { $inc: { usedCount: 1 } },
      );
      if (result.modifiedCount === 0) throw ApiError.badRequest('This coupon has reached its usage limit');
      couponReserved = true;
    }

    return await Order.create({
      user: userId,
      items: lines,
      subtotal,
      discount,
      total: subtotal - discount,
      couponCode: coupon?.code ?? '',
      shippingAddress,
    });
  } catch (err) {
    await restock(reserved);
    if (couponReserved) await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } });
    throw err;
  }
}
