import { Booking } from '../models/Booking.js';
import { Gym } from '../models/Gym.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Seller } from '../models/Seller.js';
import { Subscription } from '../models/Subscription.js';
import { Trainer } from '../models/Trainer.js';
import { User } from '../models/User.js';
import { ordersToCsv } from '../services/reports.js';
import { ApiError } from '../utils/ApiError.js';

const MONTHS_IN_CHART = 6;
const TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Sums `field` per month (YYYY-MM, server time zone) for documents matching `match`. */
async function monthlyTotals(Model, match, dateField, sumField) {
  const month = { $dateToString: { format: '%Y-%m', date: `$${dateField}`, timezone: TIMEZONE } };
  const rows = await Model.aggregate([
    { $match: match },
    { $group: { _id: month, total: { $sum: `$${sumField}` } } },
  ]);
  return Object.fromEntries(rows.map((row) => [row._id, row.total]));
}

async function revenueByMonth() {
  const since = new Date();
  since.setMonth(since.getMonth() - (MONTHS_IN_CHART - 1), 1);
  since.setHours(0, 0, 0, 0);

  const [orders, memberships] = await Promise.all([
    monthlyTotals(Order, { createdAt: { $gte: since }, status: { $ne: 'cancelled' } }, 'createdAt', 'total'),
    monthlyTotals(Subscription, { reviewedAt: { $gte: since }, status: 'active' }, 'reviewedAt', 'planSnapshot.price'),
  ]);

  return Array.from({ length: MONTHS_IN_CHART }, (_, i) => {
    const date = new Date(since);
    date.setMonth(since.getMonth() + i);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return { month: key, orders: orders[key] ?? 0, memberships: memberships[key] ?? 0 };
  });
}

async function sum(Model, match, field) {
  const [row] = await Model.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: `$${field}` } } }]);
  return row?.total ?? 0;
}

/** GET /api/admin/stats */
export async function getStats(_req, res) {
  const now = new Date();
  const [
    customers, trainers, sellers, gyms, products, orders, bookings,
    pendingTrainers, pendingSellers, pendingSubscriptions, activeMemberships,
    orderRevenue, membershipRevenue, monthly, recentOrders,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Trainer.countDocuments({ isApproved: true }),
    Seller.countDocuments({ isApproved: true }),
    Gym.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true }),
    Order.countDocuments(),
    Booking.countDocuments(),
    Trainer.countDocuments({ isApproved: false }),
    Seller.countDocuments({ isApproved: false }),
    Subscription.countDocuments({ status: 'pending' }),
    Subscription.countDocuments({ status: 'active', endDate: { $gt: now } }),
    sum(Order, { status: { $ne: 'cancelled' } }, 'total'),
    sum(Subscription, { status: 'active' }, 'planSnapshot.price'),
    revenueByMonth(),
    Order.find().populate('user', 'name').sort({ createdAt: -1 }).limit(5),
  ]);

  res.json({
    counts: { customers, trainers, sellers, gyms, products, orders, bookings, activeMemberships },
    pending: { trainers: pendingTrainers, sellers: pendingSellers, subscriptions: pendingSubscriptions },
    revenue: { orders: orderRevenue, memberships: membershipRevenue, total: orderRevenue + membershipRevenue },
    monthly,
    recentOrders,
  });
}

/** GET /api/admin/customers — customers with order/booking/membership summaries. */
export async function listCustomers(_req, res) {
  const now = new Date();
  const [customers, orderStats, bookingStats, memberships] = await Promise.all([
    User.find({ role: 'customer' }).sort({ createdAt: -1 }).lean(),
    Order.aggregate([
      { $group: { _id: '$user', count: { $sum: 1 }, spent: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] } } } },
    ]),
    Booking.aggregate([{ $group: { _id: '$customer', count: { $sum: 1 } } }]),
    Subscription.find({ status: 'active', endDate: { $gt: now } }).select('user planSnapshot.name endDate').lean(),
  ]);

  const indexBy = (rows, key) => Object.fromEntries(rows.map((row) => [String(row[key]), row]));
  const ordersBy = indexBy(orderStats, '_id');
  const bookingsBy = indexBy(bookingStats, '_id');
  const membershipBy = indexBy(memberships, 'user');

  res.json({
    customers: customers.map(({ password, ...customer }) => {
      const id = String(customer._id);
      return {
        ...customer,
        orderCount: ordersBy[id]?.count ?? 0,
        totalSpent: ordersBy[id]?.spent ?? 0,
        bookingCount: bookingsBy[id]?.count ?? 0,
        membership: membershipBy[id] ? { plan: membershipBy[id].planSnapshot.name, endDate: membershipBy[id].endDate } : null,
      };
    }),
  });
}

/** GET /api/admin/customers/:id — full history for one customer. */
export async function getCustomer(req, res) {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!customer) throw ApiError.notFound('Customer not found');

  const [subscriptions, orders, bookings] = await Promise.all([
    Subscription.find({ user: customer._id }).sort({ createdAt: -1 }),
    Order.find({ user: customer._id }).sort({ createdAt: -1 }),
    Booking.find({ customer: customer._id })
      .populate({ path: 'trainer', select: 'user', populate: { path: 'user', select: 'name' } })
      .sort({ sessionDate: -1 }),
  ]);
  res.json({ customer, subscriptions, orders, bookings });
}

/** PATCH /api/admin/users/:id/status — activate / deactivate any non-admin account. */
export async function setUserStatus(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'admin') throw ApiError.badRequest('Admin accounts cannot be deactivated');

  user.isActive = req.body.isActive;
  await user.save();
  res.json({ user });
}

/** GET /api/admin/export/orders — all orders as a downloadable CSV file. */
export async function exportOrders(_req, res) {
  const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 }).lean();
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="fithub-orders.csv"');
  res.send(ordersToCsv(orders));
}
