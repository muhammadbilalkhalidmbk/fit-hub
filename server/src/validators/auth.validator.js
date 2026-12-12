import { z } from 'zod';
import { AVAILABILITY } from '../config/constants.js';
import { email, number, nullableObjectId, password, phone, text } from './common.js';

const accountFields = {
  name: text('Full name', { min: 2, max: 80 }),
  email,
  password,
  phone,
};

export const registerCustomerSchema = z.object(accountFields);

export const registerTrainerSchema = z.object({
  ...accountFields,
  specialization: text('Specialization', { max: 100 }),
  experienceYears: number('Experience', { min: 0, max: 50, int: true }),
  hourlyRate: number('Hourly rate', { min: 500, max: 50000 }),
  availability: z.enum(AVAILABILITY, { error: 'Choose your availability' }),
  bio: text('Bio', { min: 30, max: 1000 }),
  gym: nullableObjectId,
});

export const registerSellerSchema = z.object({
  ...accountFields,
  businessName: text('Business name', { max: 100 }),
  businessAddress: text('Business address', { max: 300 }),
  businessPhone: phone,
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});

export const updateProfileSchema = z
  .object({
    name: text('Full name', { min: 2, max: 80 }),
    email,
    phone,
  })
  .partial();

export const changePasswordSchema = z.object({
  currentPassword: z.string({ error: 'Current password is required' }).min(1, 'Current password is required'),
  newPassword: password,
});
