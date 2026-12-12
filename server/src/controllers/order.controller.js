import { ORDER_ITEM_TRANSITIONS } from '../config/constants.js';
import { Coupon } from '../models/Coupon.js';
import { Order } from '../models/Order.js';
import { placeOrder, restock } from '../services/order.service.js';
import { ApiError } from '../utils/ApiError.js';
import { getMySeller } from './product.controller.js';

/** POST /api/orders (customer) */
export async function createOrder(req, res) {
  const order = await placeOrder(req.user._id, req.body);
  res.status(201).json({ order });
}

/** GET /api/orders/mine (customer) */
export async function listMyOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
}

/** PATCH /api/orders/:id/cancel — a customer may cancel while nothing has shipped. */
export async function cancelMyOrder(req, res) {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw ApiError.notFound('Order not found');
  if (order.items.some((item) => item.status !== 'pending')) {
    throw ApiError.badRequest('Only orders that have not shipped yet can be cancelled');
  }

  order.items.forEach((item) => (item.status = 'cancelled'));
  await order.save();
  await restock(order.items);
  if (order.couponCode) await Coupon.updateOne({ code: order.couponCode }, { $inc: { usedCount: -1 } });
  res.json({ order });
}

/** Shapes an order for a seller: only their own items and their share of the money. */
function toSellerView(order, sellerId) {
  const items = order.items.filter((item) => item.seller.equals(sellerId));
  const sellerTotal = items
    .filter((item) => item.status !== 'cancelled')
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  return {
    _id: order._id,
    customer: order.user,
    shippingAddress: order.shippingAddress,
    createdAt: order.createdAt,
    status: order.status,
    items,
    sellerTotal,
  };
}

/** GET /api/orders/seller (seller) */
export async function listSellerOrders(req, res) {
  const seller = await getMySeller(req);
  const orders = await Order.find({ 'items.seller': seller._id })
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  res.json({ orders: orders.map((order) => toSellerView(order, seller._id)) });
}

/** GET /api/orders?status= (admin) */
export async function listAllOrders(req, res) {
  const filter = req.query.status ? { status: String(req.query.status) } : {};
  const orders = await Order.find(filter).populate('user', 'name email').sort({ createdAt: -1 });
  res.json({ orders });
}

/**
 * PATCH /api/orders/:id/status — sellers update their own items, admins update
 * every item. Only valid moves are applied (pending -> shipped -> delivered,
 * pending -> cancelled). Cancelled items go back into stock.
 */
export async function updateOrderStatus(req, res) {
  const { status } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw ApiError.notFound('Order not found');

  const seller = req.user.role === 'seller' ? await getMySeller(req) : null;
  const scope = seller ? order.items.filter((item) => item.seller.equals(seller._id)) : order.items;
  if (scope.length === 0) throw ApiError.forbidden();

  const changed = scope.filter((item) => ORDER_ITEM_TRANSITIONS[item.status].includes(status));
  if (changed.length === 0) {
    throw ApiError.badRequest(`These items can't be marked as ${status}`);
  }

  changed.forEach((item) => (item.status = status));
  await order.save();
  if (status === 'cancelled') {
    await restock(changed);
    // Nothing left of the order: give the coupon use back.
    if (order.status === 'cancelled' && order.couponCode) {
      await Coupon.updateOne({ code: order.couponCode }, { $inc: { usedCount: -1 } });
    }
  }

  await order.populate('user', 'name email');
  res.json({ order: seller ? toSellerView(order, seller._id) : order });
}
