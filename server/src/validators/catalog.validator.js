import { z } from 'zod';
import { AVAILABILITY, PRODUCT_CATEGORIES } from '../config/constants.js';
import {
  boolish,
  number,
  nullableObjectId,
  optionalEmail,
  optionalPhone,
  optionalText,
  phone,
  stringList,
  text,
} from './common.js';

/* ---------- Gyms ---------- */

export const gymSchema = z.object({
  name: text('Gym name', { max: 100 }),
  description: text('Description', { max: 1000 }),
  address: text('Address', { max: 300 }),
  city: text('City', { max: 60 }),
  phone: optionalPhone,
  email: optionalEmail,
  openingHours: optionalText(100),
  facilities: stringList.optional(),
  isActive: boolish.optional(),
});
export const gymUpdateSchema = gymSchema.partial();

/* ---------- Trainers ---------- */

export const trainerProfileSchema = z
  .object({
    specialization: text('Specialization', { max: 100 }),
    experienceYears: number('Experience', { min: 0, max: 50, int: true }),
    hourlyRate: number('Hourly rate', { min: 500, max: 50000 }),
    availability: z.enum(AVAILABILITY),
    bio: text('Bio', { min: 30, max: 1000 }),
    gym: nullableObjectId,
  })
  .partial();

export const approvalSchema = z.object({ isApproved: boolish });

export const trainerListQuery = z.object({
  search: z.string().trim().max(100).optional(),
  gym: z.string().optional(),
  availability: z.enum(AVAILABILITY).optional(),
  sort: z.enum(['rating', 'price-asc', 'price-desc', 'experience']).optional(),
  status: z.enum(['approved', 'pending']).optional(),
  scope: z.enum(['all']).optional(),
});

/* ---------- Sellers ---------- */

export const sellerProfileSchema = z
  .object({
    businessName: text('Business name', { max: 100 }),
    businessAddress: text('Business address', { max: 300 }),
    businessPhone: phone,
  })
  .partial();

/* ---------- Products ---------- */

export const productSchema = z.object({
  name: text('Product name', { max: 120 }),
  description: text('Description', { min: 10, max: 2000 }),
  price: number('Price', { min: 1, max: 10_000_000 }),
  category: z.enum(PRODUCT_CATEGORIES, { error: 'Choose a category' }),
  stock: number('Stock', { min: 0, max: 100_000, int: true }),
  isActive: boolish.optional(),
});
export const productUpdateSchema = productSchema.partial();

export const productListQuery = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  seller: z.string().optional(),
  sort: z.enum(['newest', 'price-asc', 'price-desc', 'name']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(60).optional(),
  scope: z.enum(['all']).optional(),
});

/* ---------- Membership plans ---------- */

export const planSchema = z.object({
  name: text('Plan name', { max: 60 }),
  durationMonths: number('Duration', { min: 1, max: 36, int: true }),
  price: number('Price', { min: 0 }),
  description: optionalText(300),
  features: stringList.optional(),
  isPopular: boolish.optional(),
  isActive: boolish.optional(),
});
export const planUpdateSchema = planSchema.partial();
