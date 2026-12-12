import { LOW_STOCK_THRESHOLD } from '../config/constants.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Seller } from '../models/Seller.js';
import { ApiError } from '../utils/ApiError.js';
import { getMySeller } from './product.controller.js';

/** GET /api/sellers (admin) — every seller with a product count. */
export async function listSellers(_req, res) {
  const [sellers, productCounts] = await Promise.all([
    Seller.find().populate('user', 'name email phone isActive').sort({ createdAt: -1 }).lean(),
    Product.aggregate([{ $group: { _id: '$seller', count: { $sum: 1 } } }]),
  ]);
  const countBySeller = Object.fromEntries(productCounts.map((p) => [String(p._id), p.count]));
  res.json({
    sellers: sellers.map((seller) => ({ ...seller, productCount: countBySeller[String(seller._id)] ?? 0 })),
  });
}

/** PATCH /api/sellers/:id/approval (admin) */
export async function setSellerApproval(req, res) {
  const seller = await Seller.findByIdAndUpdate(req.params.id, { isApproved: req.body.isApproved }, { returnDocument: 'after' })
    .populate('user', 'name email phone isActive');
  if (!seller) throw ApiError.notFound('Seller not found');
  res.json({ seller });
}

/** PATCH /api/sellers/me — update business details. */
export async function updateMySeller(req, res) {
  const seller = await getMySeller(req);
  Object.assign(seller, req.body);
  await seller.save();
  res.json({ profile: seller });
}

/** GET /api/sellers/me/stats — numbers for the seller dashboard. */
export async function getMySellerStats(req, res) {
  const seller = await getMySeller(req);

  const [products, [sales]] = await Promise.all([
    Product.find({ seller: seller._id }).select('name stock isActive').lean(),
    Order.aggregate([
      { $match: { 'items.seller': seller._id } },
      { $unwind: '$items' },
      { $match: { 'items.seller': seller._id } },
      {
        $group: {
          _id: null,
          orderIds: { $addToSet: '$_id' },
          revenue: {
            $sum: {
              $cond: [{ $ne: ['$items.status', 'cancelled'] }, { $multiply: ['$items.price', '$items.quantity'] }, 0],
            },
          },
          unitsSold: { $sum: { $cond: [{ $ne: ['$items.status', 'cancelled'] }, '$items.quantity', 0] } },
          pendingItems: { $sum: { $cond: [{ $eq: ['$items.status', 'pending'] }, 1, 0] } },
        },
      },
    ]),
  ]);

  res.json({
    stats: {
      products: products.length,
      activeProducts: products.filter((p) => p.isActive).length,
      orders: sales?.orderIds.length ?? 0,
      revenue: sales?.revenue ?? 0,
      unitsSold: sales?.unitsSold ?? 0,
      pendingItems: sales?.pendingItems ?? 0,
    },
    lowStock: products.filter((p) => p.stock < LOW_STOCK_THRESHOLD).sort((a, b) => a.stock - b.stock),
  });
}
