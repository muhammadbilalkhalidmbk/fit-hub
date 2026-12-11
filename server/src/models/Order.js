import mongoose from 'mongoose';
import { ORDER_ITEM_STATUS } from '../config/constants.js';
import { invariant } from '../utils/contracts.js';

/**
 * One order can contain products from several sellers. Each item keeps its own
 * fulfilment status so every seller manages only their part of the order.
 * Product name/price/image are copied in so the order never changes afterwards.
 */
const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true },
  name: { type: String, required: true },
  image: { type: String, default: '' },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ORDER_ITEM_STATUS, default: 'pending' },
});

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
    couponCode: { type: String, default: '' },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
    },
    paymentMethod: { type: String, enum: ['cod'], default: 'cod' },
    status: {
      type: String,
      enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
      default: 'pending',
    },
  },
  // Two requests changing the same order at once: the second one fails instead of restocking twice.
  { timestamps: true, optimisticConcurrency: true },
);

orderSchema.index({ 'items.seller': 1, createdAt: -1 });

/** Derives the overall order status from its items' statuses. */
export function deriveStatus(items) {
  const active = items.filter((i) => i.status !== 'cancelled');
  if (active.length === 0) return 'cancelled';
  if (active.every((i) => i.status === 'delivered')) return 'delivered';
  if (active.every((i) => i.status !== 'pending')) return 'shipped';
  if (active.some((i) => i.status !== 'pending')) return 'processing';
  return 'pending';
}

/**
 * When only part of an order is cancelled, the customer pays for the remaining
 * items only; any discount shrinks in the same proportion. A fully cancelled
 * order keeps its last amounts as a record.
 */
export function removeCancelledAmounts(order) {
  const active = order.items.filter((i) => i.status !== 'cancelled');
  if (active.length === 0 || active.length === order.items.length) return;

  const subtotal = active.reduce((sum, i) => sum + i.price * i.quantity, 0);
  if (subtotal === order.subtotal) return;

  order.discount = Math.round((order.discount * subtotal) / order.subtotal);
  order.subtotal = subtotal;
  order.total = subtotal - order.discount;
  invariant(order.discount >= 0 && order.total === order.subtotal - order.discount, 'order totals must stay consistent: total = subtotal - discount');
}

orderSchema.pre('save', function syncOrder() {
  this.status = deriveStatus(this.items);
  removeCancelledAmounts(this);
});

export const Order = mongoose.model('Order', orderSchema);
