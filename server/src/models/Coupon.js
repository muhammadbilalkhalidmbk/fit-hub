import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { ensures, requires } from '../utils/contracts.js';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountPercentage: { type: Number, required: true, min: 1, max: 100 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number, default: null, min: 0 },
    usageLimit: { type: Number, default: null, min: 1 },
    usedCount: { type: Number, default: 0 },
    validUntil: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

/** Throws a 400 ApiError explaining why the coupon can't be used for this amount. */
couponSchema.methods.assertUsable = function assertUsable(orderAmount) {
  if (!this.isActive) throw ApiError.badRequest('This coupon is no longer active');
  if (this.validUntil && this.validUntil < new Date()) throw ApiError.badRequest('This coupon has expired');
  if (this.usageLimit && this.usedCount >= this.usageLimit) {
    throw ApiError.badRequest('This coupon has reached its usage limit');
  }
  if (orderAmount < this.minOrderAmount) {
    throw ApiError.badRequest(`Spend at least PKR ${this.minOrderAmount.toLocaleString()} to use this coupon`);
  }
};

/**
 * Discount in whole rupees for an order amount.
 * Precondition: orderAmount >= 0. Postcondition: 0 <= discount <= orderAmount.
 */
couponSchema.methods.calculateDiscount = function calculateDiscount(orderAmount) {
  requires(orderAmount >= 0, 'the order amount cannot be negative');
  const discount = Math.round((orderAmount * this.discountPercentage) / 100);
  const result = this.maxDiscountAmount ? Math.min(discount, this.maxDiscountAmount) : discount;
  ensures(result >= 0 && result <= orderAmount, 'the discount must stay between 0 and the order amount');
  return result;
};

export const Coupon = mongoose.model('Coupon', couponSchema);
