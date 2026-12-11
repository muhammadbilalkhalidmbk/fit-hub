import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { InvariantError } from '../../src/utils/contracts.js';
import { Order, deriveStatus, removeCancelledAmounts } from '../../src/models/Order.js';

const items = (...statuses) => statuses.map((status) => ({ status }));

describe('deriveStatus (order status comes from its items)', () => {
  const cases = [
    ['all pending', ['pending', 'pending'], 'pending'],
    ['one item shipped', ['pending', 'shipped'], 'processing'],
    ['one delivered, one pending', ['pending', 'delivered'], 'processing'],
    ['all shipped', ['shipped', 'shipped'], 'shipped'],
    ['shipped and delivered mix', ['shipped', 'delivered'], 'shipped'],
    ['all delivered', ['delivered', 'delivered'], 'delivered'],
    ['all cancelled', ['cancelled', 'cancelled'], 'cancelled'],
    ['cancelled items are ignored (rest pending)', ['cancelled', 'pending'], 'pending'],
    ['cancelled items are ignored (rest delivered)', ['cancelled', 'delivered'], 'delivered'],
    ['single pending item', ['pending'], 'pending'],
    ['no items at all', [], 'cancelled'],
  ];
  for (const [name, statuses, expected] of cases) {
    it(`${name} -> ${expected}`, () => assert.equal(deriveStatus(items(...statuses)), expected));
  }
});

describe('removeCancelledAmounts', () => {
  const order = (lines, subtotal, discount) => ({
    items: lines.map(([price, quantity, status]) => ({ price, quantity, status })),
    subtotal,
    discount,
    total: subtotal - discount,
  });

  it('charges only for the items that are left, shrinking the discount in proportion', () => {
    const o = order([[1000, 1, 'pending'], [1000, 1, 'cancelled']], 2000, 200);
    removeCancelledAmounts(o);
    assert.deepEqual([o.subtotal, o.discount, o.total], [1000, 100, 900]);
  });

  it('rejects an order whose discount is negative (class invariant)', () => {
    const o = order([[1000, 1, 'pending'], [1000, 1, 'cancelled']], 2000, -200);
    assert.throws(() => removeCancelledAmounts(o), InvariantError);
  });

  it('keeps the original amounts when nothing was cancelled', () => {
    const o = order([[1000, 2, 'pending']], 2000, 200);
    removeCancelledAmounts(o);
    assert.deepEqual([o.subtotal, o.discount, o.total], [2000, 200, 1800]);
  });

  it('keeps the last amounts as a record when everything was cancelled', () => {
    const o = order([[1000, 1, 'cancelled']], 1000, 100);
    removeCancelledAmounts(o);
    assert.deepEqual([o.subtotal, o.discount, o.total], [1000, 100, 900]);
  });
});

describe('Order schema', () => {
  const valid = () => ({
    user: '65f000000000000000000001',
    items: [{ product: '65f000000000000000000002', seller: '65f000000000000000000003', name: 'Whey', price: 100, quantity: 1 }],
    subtotal: 100,
    total: 100,
    shippingAddress: { fullName: 'Ali', phone: '03001234567', address: 'House 1', city: 'Islamabad' },
  });

  it('accepts a complete order with cash on delivery by default', () => {
    const order = new Order(valid());
    assert.equal(order.validateSync(), undefined);
    assert.equal(order.paymentMethod, 'cod');
    assert.equal(order.items[0].status, 'pending');
  });

  it('rejects an order without items', () => {
    assert.ok(new Order({ ...valid(), items: [] }).validateSync()?.errors.items);
  });

  it('rejects a quantity of zero', () => {
    const data = valid();
    data.items[0].quantity = 0;
    assert.ok(new Order(data).validateSync());
  });
});
