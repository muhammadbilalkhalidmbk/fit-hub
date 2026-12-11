import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { cancelMyOrder, createOrder, listSellerOrders, updateOrderStatus } from '../../src/controllers/order.controller.js';
import { Coupon } from '../../src/models/Coupon.js';
import { Order } from '../../src/models/Order.js';
import { Product } from '../../src/models/Product.js';
import { Seller } from '../../src/models/Seller.js';
import { User } from '../../src/models/User.js';

const fakeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  return res;
};
const id = (value) => ({ value, equals: (other) => other === value || other?.value === value, toString: () => value });

/** An order document double whose save() runs the same status/amount rules as the real schema. */
function orderDoc(items, extra = {}) {
  const doc = {
    _id: 'o1', user: 'u1', couponCode: '', status: 'pending',
    subtotal: 0, discount: 0, total: 0,
    items: items.map((i) => ({ product: i.product ?? 'p1', quantity: i.quantity ?? 1, price: i.price ?? 100, seller: id(i.seller ?? 's1'), status: i.status ?? 'pending' })),
    async save() {
      const active = this.items.filter((i) => i.status !== 'cancelled');
      this.status = active.length === 0 ? 'cancelled' : this.status;
      return this;
    },
    async populate() { return this; },
    ...extra,
  };
  return doc;
}

let stockUpdates;
let couponUpdates;
const stub = () => {
  stockUpdates = [];
  couponUpdates = [];
  mock.method(Product, 'updateOne', async (filter, update) => { stockUpdates.push([filter._id, update.$inc.stock]); return { modifiedCount: 1 }; });
  mock.method(Coupon, 'updateOne', async (filter, update) => { couponUpdates.push([filter.code, update.$inc.usedCount]); return { modifiedCount: 1 }; });
};

afterEach(() => mock.restoreAll());

describe('cancelMyOrder', () => {
  const run = (doc) => {
    stub();
    mock.method(Order, 'findOne', async () => doc);
    const res = fakeRes();
    return cancelMyOrder({ params: { id: 'o1' }, user: { _id: 'u1' } }, res).then(() => res);
  };

  it('cancels every item, restocks them and gives the coupon use back', async () => {
    const doc = orderDoc([{ product: 'a', quantity: 2 }, { product: 'b', quantity: 1 }], { couponCode: 'SAVE20' });
    const res = await run(doc);
    assert.ok(res.body.order.items.every((i) => i.status === 'cancelled'));
    assert.deepEqual(stockUpdates, [['a', 2], ['b', 1]]);
    assert.deepEqual(couponUpdates, [['SAVE20', -1]]);
  });

  it('does not touch coupons when none was used', async () => {
    await run(orderDoc([{}]));
    assert.equal(couponUpdates.length, 0);
  });

  it('refuses once an item has shipped', async () => {
    await assert.rejects(run(orderDoc([{}, { status: 'shipped' }])), /have not shipped/);
    assert.equal(stockUpdates.length, 0);
  });

  it('returns 404 when the order is not the customer\'s', async () => {
    await assert.rejects(run(null), (e) => e.statusCode === 404);
  });
});

describe('updateOrderStatus', () => {
  const run = ({ doc, user, status, seller }) => {
    stub();
    mock.method(Order, 'findById', async () => doc);
    mock.method(Seller, 'findOne', async () => seller ?? null);
    const res = fakeRes();
    return updateOrderStatus({ params: { id: 'o1' }, body: { status }, user }, res).then(() => res);
  };
  const admin = { _id: 'a1', role: 'admin' };
  const sellerUser = { _id: 'su1', role: 'seller' };
  const seller1 = { _id: id('s1') };

  it('lets an admin ship all pending items', async () => {
    const doc = orderDoc([{}, { seller: 's2' }]);
    const res = await run({ doc, user: admin, status: 'shipped' });
    assert.ok(res.body.order.items.every((i) => i.status === 'shipped'));
  });

  it('limits a seller to their own items', async () => {
    const doc = orderDoc([{ seller: 's1' }, { seller: 's2' }]);
    await run({ doc, user: sellerUser, status: 'shipped', seller: seller1 });
    assert.deepEqual(doc.items.map((i) => i.status), ['shipped', 'pending']);
  });

  it('forbids a seller who has no items in the order', async () => {
    const doc = orderDoc([{ seller: 's2' }]);
    await assert.rejects(run({ doc, user: sellerUser, status: 'shipped', seller: seller1 }), (e) => e.statusCode === 403);
  });

  it('only applies legal transitions and rejects the rest', async () => {
    const doc = orderDoc([{ status: 'delivered' }]);
    await assert.rejects(run({ doc, user: admin, status: 'cancelled' }), /can't be marked as cancelled/);
  });

  it('skips items that cannot make the move while changing the others', async () => {
    const doc = orderDoc([{ status: 'pending' }, { status: 'shipped' }]);
    await run({ doc, user: admin, status: 'shipped' });
    assert.deepEqual(doc.items.map((i) => i.status), ['shipped', 'shipped']);
  });

  it('restocks cancelled items and returns the coupon when the whole order is cancelled', async () => {
    const doc = orderDoc([{ product: 'a', quantity: 4 }], { couponCode: 'SAVE20' });
    await run({ doc, user: admin, status: 'cancelled' });
    assert.deepEqual(stockUpdates, [['a', 4]]);
    assert.deepEqual(couponUpdates, [['SAVE20', -1]]);
  });

  it('restocks but keeps the coupon when only part of the order is cancelled', async () => {
    const doc = orderDoc([{ seller: 's1', product: 'a' }, { seller: 's2', product: 'b' }], { couponCode: 'SAVE20' });
    await run({ doc, user: sellerUser, status: 'cancelled', seller: seller1 });
    assert.deepEqual(stockUpdates, [['a', 1]]);
    assert.equal(couponUpdates.length, 0);
  });

  it('returns 404 for an unknown order', async () => {
    await assert.rejects(run({ doc: null, user: admin, status: 'shipped' }), (e) => e.statusCode === 404);
  });
});

describe('listSellerOrders', () => {
  it('shows a seller only their own items and their share of the money', async () => {
    const doc = orderDoc([{ seller: 's1', price: 100, quantity: 2 }, { seller: 's2', price: 999 }, { seller: 's1', price: 50, status: 'cancelled' }]);
    mock.method(Seller, 'findOne', async () => seller1());
    mock.method(Order, 'find', () => ({ populate: () => ({ sort: async () => [doc] }) }));
    const res = fakeRes();
    await listSellerOrders({ user: { _id: 'su1' } }, res);
    const [view] = res.body.orders;
    assert.equal(view.items.length, 2);
    assert.equal(view.sellerTotal, 200); // cancelled item excluded
    function seller1() { return { _id: id('s1') }; }
  });
});

describe('createOrder', () => {
  it('responds 201 with the placed order', async () => {
    mock.method(User, 'find', () => ({ distinct: async () => [] }));
    mock.method(Seller, 'find', () => ({ distinct: async () => ['s1'] }));
    mock.method(Product, 'find', async () => [{ _id: 'p1', name: 'Whey', price: 100, stock: 5, seller: 's1', image: '' }]);
    mock.method(Product, 'updateOne', async () => ({ modifiedCount: 1 }));
    mock.method(Order, 'create', async (data) => ({ _id: 'o9', ...data }));
    const res = fakeRes();
    await createOrder({ user: { _id: 'u1' }, body: { items: [{ product: 'p1', quantity: 2 }], shippingAddress: {} } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.order.total, 200);
  });
});
