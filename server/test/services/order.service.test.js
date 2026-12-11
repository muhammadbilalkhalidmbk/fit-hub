import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { Coupon } from '../../src/models/Coupon.js';
import { Order } from '../../src/models/Order.js';
import { Product } from '../../src/models/Product.js';
import { Seller } from '../../src/models/Seller.js';
import { User } from '../../src/models/User.js';
import { placeOrder, restock } from '../../src/services/order.service.js';

const SELLER = 'seller-1';
const address = { fullName: 'Ali', phone: '03001234567', address: 'House 1', city: 'Islamabad' };

/** Fake in-memory stock so atomic "reserve" updates behave like MongoDB's conditional $inc. */
let stock;
let productUpdates;
let couponUpdates;
let created;

const product = (id, price, stockLeft, extra = {}) => ({ _id: id, name: `Product ${id}`, price, seller: SELLER, image: '', ...extra });

function setup({ products, coupon = null, couponConflict = false, orderFails = false }) {
  stock = Object.fromEntries(products.map((p) => [p._id, p.stock]));
  productUpdates = [];
  couponUpdates = [];
  created = [];

  mock.method(User, 'find', () => ({ distinct: async () => [] }));
  mock.method(Seller, 'find', () => ({ distinct: async () => [SELLER] }));
  mock.method(Product, 'find', async (filter) => products.filter((p) => filter._id.$in.includes(p._id)).map((p) => ({ ...p, stock: stock[p._id] })));
  mock.method(Product, 'updateOne', async (filter, update) => {
    productUpdates.push({ id: filter._id, inc: update.$inc.stock });
    if (update.$inc.stock < 0) {
      if (stock[filter._id] < filter.stock.$gte) return { modifiedCount: 0 };
      stock[filter._id] += update.$inc.stock;
    } else {
      stock[filter._id] += update.$inc.stock;
    }
    return { modifiedCount: 1 };
  });
  mock.method(Coupon, 'findOne', async ({ code }) => (coupon && coupon.code === code ? coupon : null));
  mock.method(Coupon, 'updateOne', async (_filter, update) => {
    couponUpdates.push(update.$inc.usedCount);
    return { modifiedCount: couponConflict && update.$inc.usedCount > 0 ? 0 : 1 };
  });
  mock.method(Order, 'create', async (data) => {
    if (orderFails) throw new Error('database down');
    created.push(data);
    return data;
  });
}

const cart = (...pairs) => pairs.map(([product, quantity]) => ({ product, quantity }));
const coupon10 = () => new Coupon({ code: 'WELCOME10', discountPercentage: 10 });

afterEach(() => mock.restoreAll());

describe('placeOrder', () => {
  describe('successful orders', () => {
    beforeEach(() => setup({ products: [{ ...product('a', 1000), stock: 5 }, { ...product('b', 500), stock: 1 }], coupon: coupon10() }));

    it('prices the order from the database and reserves stock', async () => {
      const order = await placeOrder('u1', { items: cart(['a', 2], ['b', 1]), shippingAddress: address });
      assert.equal(order.subtotal, 2500);
      assert.equal(order.total, 2500);
      assert.deepEqual(stock, { a: 3, b: 0 });
      assert.equal(order.items.length, 2);
      assert.equal(order.items[0].seller, SELLER);
    });

    it('combines duplicate cart lines into one', async () => {
      const order = await placeOrder('u1', { items: cart(['a', 1], ['a', 2]), shippingAddress: address });
      assert.equal(order.items.length, 1);
      assert.equal(order.items[0].quantity, 3);
      assert.equal(stock.a, 2);
    });

    it('applies a coupon and counts its use', async () => {
      const order = await placeOrder('u1', { items: cart(['a', 1]), couponCode: 'WELCOME10', shippingAddress: address });
      assert.equal(order.discount, 100);
      assert.equal(order.total, 900);
      assert.equal(order.couponCode, 'WELCOME10');
      assert.deepEqual(couponUpdates, [1]);
    });

    it('allows buying exactly the remaining stock (boundary)', async () => {
      await placeOrder('u1', { items: cart(['b', 1]), shippingAddress: address });
      assert.equal(stock.b, 0);
    });
  });

  describe('rejected orders', () => {
    beforeEach(() => setup({ products: [{ ...product('a', 1000), stock: 2 }, { ...product('z', 10), stock: 0 }], coupon: coupon10() }));

    it('rejects a product that is no longer for sale', async () => {
      await assert.rejects(placeOrder('u1', { items: cart(['gone', 1]), shippingAddress: address }), /no longer available/);
    });

    it('says how many are left when stock is short', async () => {
      await assert.rejects(placeOrder('u1', { items: cart(['a', 3]), shippingAddress: address }), /Only 2 left of "Product a"/);
    });

    it('says when a product is out of stock', async () => {
      await assert.rejects(placeOrder('u1', { items: cart(['z', 1]), shippingAddress: address }), /out of stock/);
    });

    it('rejects an unknown coupon without touching stock', async () => {
      await assert.rejects(placeOrder('u1', { items: cart(['a', 1]), couponCode: 'NOPE', shippingAddress: address }), /Invalid coupon/);
      assert.equal(productUpdates.length, 0);
    });
  });

  describe('rollback when a later step fails', () => {
    it('puts earlier reservations back when a second product sells out at the last moment', async () => {
      setup({ products: [{ ...product('a', 100), stock: 5 }, { ...product('b', 100), stock: 5 }] });
      // another customer buys the last "b" after our stock check but before our update
      const original = Product.updateOne;
      mock.method(Product, 'updateOne', async (filter, update) => {
        if (filter._id === 'b' && update.$inc.stock < 0) return { modifiedCount: 0 };
        return original(filter, update);
      });
      await assert.rejects(placeOrder('u1', { items: cart(['a', 2], ['b', 1]), shippingAddress: address }), /just sold out/);
      assert.equal(stock.a, 5, 'stock of "a" must be restored');
      assert.equal(created.length, 0);
    });

    it('restores stock when the coupon hits its usage limit in the meantime', async () => {
      setup({ products: [{ ...product('a', 100), stock: 5 }], coupon: coupon10(), couponConflict: true });
      await assert.rejects(placeOrder('u1', { items: cart(['a', 2]), couponCode: 'WELCOME10', shippingAddress: address }), /usage limit/);
      assert.equal(stock.a, 5);
    });

    it('restores stock and the coupon use when saving the order fails', async () => {
      setup({ products: [{ ...product('a', 100), stock: 5 }], coupon: coupon10(), orderFails: true });
      await assert.rejects(placeOrder('u1', { items: cart(['a', 2]), couponCode: 'WELCOME10', shippingAddress: address }), /database down/);
      assert.equal(stock.a, 5);
      assert.deepEqual(couponUpdates, [1, -1]);
    });
  });
});

describe('restock', () => {
  it('adds the quantity of every item back to its product', async () => {
    setup({ products: [{ ...product('a', 1), stock: 1 }, { ...product('b', 1), stock: 1 }] });
    await restock([{ product: 'a', quantity: 3 }, { product: 'b', quantity: 2 }]);
    assert.deepEqual(stock, { a: 4, b: 3 });
  });

  it('does nothing for an empty list', async () => {
    setup({ products: [] });
    await restock([]);
    assert.equal(productUpdates.length, 0);
  });
});
