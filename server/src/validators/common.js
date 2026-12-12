import { z } from 'zod';

/** Reusable Zod building blocks. They accept both JSON and multipart (string) input. */

const isEmpty = (v) => v === '' || v === null || v === undefined;

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const text = (label, { min = 1, max = 2000 } = {}) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

export const optionalText = (max = 2000) => z.string().trim().max(max).optional();

export const email = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

export const optionalEmail = z.union([z.literal(''), email]).optional();

export const phone = z
  .string({ error: 'Phone number is required' })
  .trim()
  .regex(/^\+?[\d\s-]{7,20}$/, 'Enter a valid phone number');

export const password = z
  .string({ error: 'Password is required' })
  .min(6, 'Password must be at least 6 characters')
  .max(100, 'Password is too long');

/** A required number, e.g. `number('Price', { min: 0 })`. Accepts "123" strings. */
export function number(label, { min, max, int = false } = {}) {
  let schema = z.number({
    error: (issue) => (issue.input === undefined ? `${label} is required` : `${label} must be a number`),
  });
  if (int) schema = schema.int(`${label} must be a whole number`);
  if (min !== undefined) schema = schema.min(min, `${label} must be at least ${min}`);
  if (max !== undefined) schema = schema.max(max, `${label} must be at most ${max}`);
  return z.preprocess((v) => (isEmpty(v) ? undefined : Number(v)), schema);
}

/** An optional number; an empty value is simply ignored. */
export function optionalNumber(label, { min, max } = {}) {
  let schema = z.number({ error: `${label} must be a number` });
  if (min !== undefined) schema = schema.min(min, `${label} must be at least ${min}`);
  if (max !== undefined) schema = schema.max(max, `${label} must be at most ${max}`);
  return z.preprocess((v) => (isEmpty(v) ? undefined : Number(v)), schema.optional());
}

/** An optional phone number that may also be left blank. */
export const optionalPhone = z.union([z.literal(''), phone]).optional();

/** An optional number where an empty value means "no limit" (stored as null). */
export function nullableNumber(label, { min, int = false } = {}) {
  let schema = z.number({ error: `${label} must be a number` });
  if (int) schema = schema.int(`${label} must be a whole number`);
  if (min !== undefined) schema = schema.min(min, `${label} must be at least ${min}`);
  return z.preprocess((v) => (v === '' || v === null ? null : v === undefined ? undefined : Number(v)), schema.nullable()).optional();
}

/** Accepts true/false or "true"/"false" (multipart forms send strings). */
export const boolish = z.preprocess(
  (v) => (v === 'true' ? true : v === 'false' ? false : v),
  z.boolean({ error: 'Must be true or false' }),
);

/** Accepts an array or a comma/new-line separated string. */
export const stringList = z.preprocess(
  (v) => (typeof v === 'string' ? v.split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : v),
  z.array(z.string().trim().min(1)).max(30, 'Too many items'),
);

/** Optional reference that can be cleared with an empty string (stored as null). */
export const nullableObjectId = z.preprocess((v) => (v === '' ? null : v), objectId.nullable()).optional();
