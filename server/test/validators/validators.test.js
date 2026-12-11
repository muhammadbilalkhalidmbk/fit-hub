import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { changePasswordSchema, loginSchema, registerCustomerSchema, registerTrainerSchema } from '../../src/validators/auth.validator.js';
import { couponSchema, createBookingSchema, createOrderSchema, orderStatusSchema, reviewSchema, subscribeSchema } from '../../src/validators/commerce.validator.js';
import { boolish, nullableNumber, number, objectId, optionalNumber, stringList } from '../../src/validators/common.js';

const ID = '65f0000000000000000000aa';
const firstError = (result) => result.error.issues[0].message;

describe('common validators', () => {
  it('objectId accepts 24 hex characters only', () => {
    assert.ok(objectId.safeParse(ID).success);
    for (const bad of ['', 'abc', ID + '0', 'zzzzzzzzzzzzzzzzzzzzzzzz']) assert.equal(objectId.safeParse(bad).success, false);
  });

  it('number converts numeric strings and checks min, max and whole numbers', () => {
    const schema = number('Qty', { min: 1, max: 20, int: true });
    assert.equal(schema.parse('5'), 5);
    assert.equal(schema.safeParse(0).success, false); // below min
    assert.equal(schema.safeParse(21).success, false); // above max
    assert.equal(schema.safeParse(1).success, true); // boundary
    assert.equal(schema.safeParse(20).success, true); // boundary
    assert.equal(schema.safeParse(2.5).success, false); // not whole
    assert.match(firstError(schema.safeParse(undefined)), /required/);
    assert.match(firstError(schema.safeParse('abc')), /must be a number/);
  });

  it('optionalNumber and nullableNumber treat empty input as "not given"', () => {
    assert.equal(optionalNumber('X').parse(''), undefined);
    assert.equal(nullableNumber('X').parse(''), null);
    assert.equal(nullableNumber('X').parse('7'), 7);
    assert.equal(nullableNumber('X').parse(undefined), undefined);
  });

  it('boolish accepts booleans and their string forms', () => {
    assert.equal(boolish.parse('true'), true);
    assert.equal(boolish.parse('false'), false);
    assert.equal(boolish.parse(true), true);
    assert.equal(boolish.safeParse('yes').success, false);
  });

  it('stringList splits comma/newline text and enforces a maximum', () => {
    assert.deepEqual(stringList.parse('Sauna, Pool\nParking,'), ['Sauna', 'Pool', 'Parking']);
    assert.equal(stringList.safeParse(Array.from({ length: 31 }, (_, i) => `f${i}`)).success, false);
  });
});

describe('auth validators', () => {
  const customer = { name: 'Ali Khan', email: '  ALI@Example.com ', password: 'secret1', phone: '0300 1234567' };

  it('normalises the email (trim + lower case)', () => {
    assert.equal(registerCustomerSchema.parse(customer).email, 'ali@example.com');
  });

  it('password length boundary is 6', () => {
    assert.equal(registerCustomerSchema.safeParse({ ...customer, password: '12345' }).success, false);
    assert.equal(registerCustomerSchema.safeParse({ ...customer, password: '123456' }).success, true);
  });

  it('rejects bad emails and phone numbers', () => {
    assert.equal(registerCustomerSchema.safeParse({ ...customer, email: 'nope' }).success, false);
    assert.equal(registerCustomerSchema.safeParse({ ...customer, phone: 'abc' }).success, false);
  });

  it('trainer hourly rate boundaries are 500 and 50000', () => {
    const trainer = { ...customer, specialization: 'Yoga', experienceYears: 3, availability: 'both', bio: 'x'.repeat(30) };
    for (const [rate, ok] of [[499, false], [500, true], [50000, true], [50001, false]]) {
      assert.equal(registerTrainerSchema.safeParse({ ...trainer, hourlyRate: rate }).success, ok, `rate ${rate}`);
    }
  });

  it('trainer bio needs at least 30 characters', () => {
    const trainer = { ...customer, specialization: 'Yoga', experienceYears: 3, availability: 'both', hourlyRate: 1000 };
    assert.equal(registerTrainerSchema.safeParse({ ...trainer, bio: 'x'.repeat(29) }).success, false);
  });

  it('login only requires a non-empty password', () => {
    assert.equal(loginSchema.safeParse({ email: 'a@b.co', password: '' }).success, false);
    assert.equal(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success, true);
  });

  it('changePassword applies the password rules to the new password', () => {
    assert.equal(changePasswordSchema.safeParse({ currentPassword: 'old', newPassword: '123' }).success, false);
  });
});

describe('commerce validators', () => {
  const address = { fullName: 'Ali Khan', phone: '03001234567', address: 'House 1, F-7', city: 'Islamabad' };

  it('createOrder accepts a normal cart and upper-cases the coupon', () => {
    const parsed = createOrderSchema.parse({ items: [{ product: ID, quantity: '2' }], couponCode: 'welcome10', shippingAddress: address });
    assert.equal(parsed.couponCode, 'WELCOME10');
    assert.equal(parsed.items[0].quantity, 2);
  });

  it('createOrder rejects an empty cart, 51 lines and quantity 21', () => {
    assert.equal(createOrderSchema.safeParse({ items: [], shippingAddress: address }).success, false);
    const many = Array.from({ length: 51 }, () => ({ product: ID, quantity: 1 }));
    assert.equal(createOrderSchema.safeParse({ items: many, shippingAddress: address }).success, false);
    assert.equal(createOrderSchema.safeParse({ items: [{ product: ID, quantity: 21 }], shippingAddress: address }).success, false);
  });

  it('order status only allows the seller/admin moves', () => {
    assert.ok(orderStatusSchema.safeParse({ status: 'shipped' }).success);
    assert.equal(orderStatusSchema.safeParse({ status: 'pending' }).success, false);
  });

  it('coupon code format is 3-30 letters, digits, - or _', () => {
    const base = { discountPercentage: 10 };
    assert.equal(couponSchema.parse({ ...base, code: 'sale-20' }).code, 'SALE-20');
    for (const bad of ['ab', 'has space', 'x'.repeat(31), 'no$']) assert.equal(couponSchema.safeParse({ ...base, code: bad }).success, false);
  });

  it('coupon discount must be 1..100 and empty limits become null', () => {
    assert.equal(couponSchema.safeParse({ code: 'ABC', discountPercentage: 0 }).success, false);
    assert.equal(couponSchema.safeParse({ code: 'ABC', discountPercentage: 101 }).success, false);
    const parsed = couponSchema.parse({ code: 'ABC', discountPercentage: 100, usageLimit: '', maxDiscountAmount: '' });
    assert.equal(parsed.usageLimit, null);
    assert.equal(parsed.maxDiscountAmount, null);
  });

  it('booking duration is a whole number from 1 to 4 hours', () => {
    const base = { trainer: ID, sessionDate: '2027-01-01T10:00:00Z', mode: 'online' };
    for (const [hours, ok] of [[0, false], [1, true], [4, true], [5, false], [1.5, false]]) {
      assert.equal(createBookingSchema.safeParse({ ...base, durationHours: hours }).success, ok, `${hours}h`);
    }
    assert.equal(createBookingSchema.safeParse({ ...base, durationHours: 1, mode: 'phone' }).success, false);
    assert.equal(createBookingSchema.safeParse({ ...base, durationHours: 1, sessionDate: 'tomorrow-ish' }).success, false);
  });

  it('review rating is 1..5', () => {
    for (const [rating, ok] of [[0, false], [1, true], [5, true], [6, false]]) {
      assert.equal(reviewSchema.safeParse({ rating }).success, ok, `rating ${rating}`);
    }
  });

  it('subscription needs a known payment method and a 4+ character transaction id', () => {
    assert.equal(subscribeSchema.safeParse({ plan: ID, paymentMethod: 'jazzcash', transactionId: 'TX12' }).success, true);
    assert.equal(subscribeSchema.safeParse({ plan: ID, paymentMethod: 'paypal', transactionId: 'TX12' }).success, false);
    assert.equal(subscribeSchema.safeParse({ plan: ID, paymentMethod: 'bank', transactionId: 'TX1' }).success, false);
  });
});
