import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { orderToRow, ordersToCsv } from '../../src/services/reports.js';
import { parseCsv } from '../../src/utils/csv.js';

const order = {
  _id: '65f000000000000000000001',
  createdAt: '2026-12-10T08:30:00.000Z',
  user: { name: 'Ali Khan', email: 'ali@example.com' },
  status: 'shipped',
  items: [{ quantity: 2 }, { quantity: 3 }],
  subtotal: 5000,
  discount: 500,
  total: 4500,
  couponCode: 'WELCOME10',
};

describe('order report', () => {
  it('flattens an order into one row and totals the item quantities', () => {
    const row = orderToRow(order);
    assert.equal(row.items, 5);
    assert.equal(row.date, '2026-12-10');
    assert.equal(row.customer, 'Ali Khan');
  });

  it('copes with a deleted customer', () => {
    assert.equal(orderToRow({ ...order, user: null }).customer, '');
  });

  it('produces a CSV with one header and one line per order', () => {
    const rows = parseCsv(ordersToCsv([order, { ...order, _id: '65f000000000000000000002' }]));
    assert.equal(rows.length, 3);
    assert.equal(rows[0][0], 'Order ID');
    assert.equal(rows[2][0], '65f000000000000000000002');
    assert.equal(rows[1][8], '4500');
  });
});
