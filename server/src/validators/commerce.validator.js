import { z } from 'zod';
import { PAYMENT_METHODS, SESSION_MODES } from '../config/constants.js';
import {
  boolish,
  nullableNumber,
  number,
  objectId,
  optionalNumber,
  optionalText,
  phone,
  text,
} from './common.js';

/* ---------- Subscriptions ---------- */

export const subscribeSchema = z.object({
  plan: objectId,
  paymentMethod: z.enum(PAYMENT_METHODS, { error: 'Choose a payment method' }),
  transactionId: text('Transaction ID', { min: 4, max: 50 }),
});

export const rejectSchema = z.object({
  reason: text('Reason', { min: 3, max: 300 }),
});

/* ---------- Orders ---------- */

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        product: objectId,
        quantity: number('Quantity', { min: 1, max: 20, int: true }),
      }),
    )
    .min(1, 'Your cart is empty')
    .max(50, 'Too many items in one order'),
  couponCode: z.string().trim().toUpperCase().max(30).optional(),
  shippingAddress: z.object({
    fullName: text('Full name', { min: 2, max: 80 }),
    phone,
    address: text('Address', { min: 5, max: 300 }),
    city: text('City', { max: 60 }),
  }),
});

export const orderStatusSchema = z.object({
  status: z.enum(['shipped', 'delivered', 'cancelled'], { error: 'Invalid status' }),
});

/* ---------- Coupons ---------- */

export const couponSchema = z.object({
  code: z
    .string({ error: 'Code is required' })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,30}$/, 'Use 3–30 letters, numbers, - or _'),
  discountPercentage: number('Discount', { min: 1, max: 100 }),
  minOrderAmount: optionalNumber('Minimum order', { min: 0 }),
  maxDiscountAmount: nullableNumber('Max discount', { min: 1 }),
  usageLimit: nullableNumber('Usage limit', { min: 1, int: true }),
  validUntil: z
    .preprocess((v) => (v === '' ? null : v), z.coerce.date({ error: 'Invalid date' }).nullable())
    .optional(),
  isActive: boolish.optional(),
});
export const couponUpdateSchema = couponSchema.partial();

export const validateCouponSchema = z.object({
  code: text('Coupon code', { max: 30 }).toUpperCase(),
  subtotal: number('Subtotal', { min: 0 }),
});

/* ---------- Bookings & reviews ---------- */

export const createBookingSchema = z.object({
  trainer: objectId,
  sessionDate: z.coerce.date({ error: 'Choose a valid date and time' }),
  durationHours: number('Duration', { min: 1, max: 4, int: true }),
  mode: z.enum(SESSION_MODES, { error: 'Choose online or in-person' }),
  notes: optionalText(500),
});

export const bookingStatusSchema = z.object({
  status: z.enum(['confirmed', 'declined', 'completed', 'cancelled'], { error: 'Invalid status' }),
});

export const reviewSchema = z.object({
  rating: number('Rating', { min: 1, max: 5, int: true }),
  comment: optionalText(500),
});

/* ---------- Admin ---------- */

export const userStatusSchema = z.object({ isActive: boolish });
