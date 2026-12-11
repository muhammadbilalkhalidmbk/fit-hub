import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { approveSubscription, createSubscription, getReceipt, rejectSubscription } from '../../src/controllers/subscription.controller.js';
import { Plan } from '../../src/models/Plan.js';
import { Subscription } from '../../src/models/Subscription.js';
import { dayKey } from '../../src/utils/dates.js';

const fakeRes = () => {
  const res = { statusCode: 200, body: null, sent: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  res.sendFile = (file) => { res.sent = file; };
  return res;
};

afterEach(() => mock.restoreAll());

describe('createSubscription', () => {
  const plan = { _id: 'p1', name: 'Monthly', price: 3000, durationMonths: 1 };
  const body = { plan: 'p1', paymentMethod: 'jazzcash', transactionId: 'TX1234' };
  const run = (req) => { const res = fakeRes(); return createSubscription({ user: { _id: 'u1' }, body, file: { filename: 'r.png' }, ...req }, res).then(() => res); };

  it('stores a pending request with a snapshot of the plan', async () => {
    mock.method(Plan, 'findOne', async () => plan);
    mock.method(Subscription, 'exists', async () => null);
    const created = [];
    mock.method(Subscription, 'create', async (data) => { created.push(data); return data; });
    const res = await run({});
    assert.equal(res.statusCode, 201);
    assert.deepEqual(created[0].planSnapshot, { name: 'Monthly', price: 3000, durationMonths: 1 });
    assert.equal(created[0].receipt, 'r.png');
  });

  it('requires a receipt image', async () => {
    await assert.rejects(run({ file: undefined }), (e) => e.statusCode === 400 && Boolean(e.errors.receipt));
  });

  it('rejects an inactive or unknown plan', async () => {
    mock.method(Plan, 'findOne', async () => null);
    await assert.rejects(run({}), (e) => e.statusCode === 404);
  });

  it('allows only one pending request at a time', async () => {
    mock.method(Plan, 'findOne', async () => plan);
    mock.method(Subscription, 'exists', async () => ({ _id: 's0' }));
    await assert.rejects(run({}), (e) => e.statusCode === 409);
  });
});

describe('approve / reject', () => {
  const pending = (extra = {}) => ({
    _id: 's1', user: 'u1', status: 'pending', planSnapshot: { durationMonths: 3 },
    save: async function save() { return this; }, populate: async function populate() { return this; }, ...extra,
  });
  const approve = (doc, current) => {
    mock.method(Subscription, 'findById', async () => doc);
    mock.method(Subscription, 'findCurrent', async () => current);
    const res = fakeRes();
    return approveSubscription({ params: { id: 's1' } }, res).then(() => res);
  };

  it('activates a request starting today', async () => {
    const res = await approve(pending(), null);
    const s = res.body.subscription;
    assert.equal(s.status, 'active');
    assert.equal(dayKey(s.startDate), dayKey(new Date()));
    assert.ok(s.endDate > s.startDate);
    assert.ok(s.reviewedAt);
  });

  it('starts an early renewal when the current membership ends', async () => {
    const currentEnd = new Date(2027, 5, 15);
    const res = await approve(pending(), { endDate: currentEnd });
    assert.equal(dayKey(res.body.subscription.startDate), '2027-06-15');
    assert.equal(dayKey(res.body.subscription.endDate), '2027-09-15');
  });

  it('refuses a request that was already reviewed', async () => {
    await assert.rejects(approve(pending({ status: 'active' }), null), /already been reviewed/);
  });

  it('returns 404 for an unknown request', async () => {
    await assert.rejects(approve(null, null), (e) => e.statusCode === 404);
  });

  it('rejects with a reason', async () => {
    mock.method(Subscription, 'findById', async () => pending());
    const res = fakeRes();
    await rejectSubscription({ params: { id: 's1' }, body: { reason: 'Blurry receipt' } }, res);
    assert.equal(res.body.subscription.status, 'rejected');
    assert.equal(res.body.subscription.rejectionReason, 'Blurry receipt');
  });
});

describe('getReceipt (private file access)', () => {
  const doc = (userId = 'u1') => ({ user: { equals: (id) => id === userId }, receipt: 'missing-file.png' });
  const run = (user, subscription) => {
    mock.method(Subscription, 'findById', async () => subscription);
    const res = fakeRes();
    return getReceipt({ params: { id: 's1' }, user }, res).then(() => res);
  };

  it('returns 404 for an unknown subscription', async () => {
    await assert.rejects(run({ _id: 'u1', role: 'customer' }, null), (e) => e.statusCode === 404);
  });

  it('forbids other customers', async () => {
    await assert.rejects(run({ _id: 'u2', role: 'customer' }, doc()), (e) => e.statusCode === 403);
  });

  it('returns 404 when the owner asks but the file is missing on disk', async () => {
    await assert.rejects(run({ _id: 'u1', role: 'customer' }, doc()), /Receipt file is missing/);
  });

  it('lets an admin through to the file check', async () => {
    await assert.rejects(run({ _id: 'admin', role: 'admin' }, doc()), /Receipt file is missing/);
  });

});
