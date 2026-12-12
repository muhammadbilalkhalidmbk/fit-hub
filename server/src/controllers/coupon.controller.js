import { Coupon } from '../models/Coupon.js';
import { ApiError } from '../utils/ApiError.js';

/** POST /api/coupons/validate — preview a coupon's discount before placing an order. */
export async function validateCoupon(req, res) {
  const { code, subtotal } = req.body;
  const coupon = await Coupon.findOne({ code });
  if (!coupon) throw ApiError.badRequest('Invalid coupon code', { code: 'Invalid coupon code' });

  coupon.assertUsable(subtotal);
  res.json({
    coupon: { code: coupon.code, discountPercentage: coupon.discountPercentage },
    discount: coupon.calculateDiscount(subtotal),
  });
}

export async function listCoupons(_req, res) {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json({ coupons });
}

export async function createCoupon(req, res) {
  const coupon = await Coupon.create(req.body);
  res.status(201).json({ coupon });
}

export async function updateCoupon(req, res) {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true });
  if (!coupon) throw ApiError.notFound('Coupon not found');
  res.json({ coupon });
}

export async function deleteCoupon(req, res) {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw ApiError.notFound('Coupon not found');
  res.json({ message: 'Coupon deleted' });
}
