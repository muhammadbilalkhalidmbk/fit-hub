import assert from 'node:assert/strict';
import { afterEach, describe, it, mock } from 'node:test';
import { createBooking, reviewBooking, updateBookingStatus } from '../../src/controllers/booking.controller.js';
import { Booking } from '../../src/models/Booking.js';
import { Review } from '../../src/models/Review.js';
import { Subscription } from '../../src/models/Subscription.js';
import { Trainer } from '../../src/models/Trainer.js';
import { User } from '../../src/models/User.js';

const HOUR = 3600_000;
const fakeRes = () => {
  const res = { statusCode: 200, body: null };
  res.status = (code) => { res.statusCode = code; return res; };
  res.json = (body) => { res.body = body; return res; };
  return res;
};
const trainer = (extra = {}) => ({ _id: 't1', user: 'tu1', hourlyRate: 2000, availability: 'both', ...extra });
const future = (hours) => new Date(Date.now() + hours * HOUR);

function stubBookingWorld({ member = true, trainerDoc = trainer(), trainerActive = true, clash = false } = {}) {
  mock.method(Subscription, 'findCurrent', async () => (member ? { _id: 's1' } : null));
  mock.method(Trainer, 'findOne', async () => trainerDoc);
  mock.method(User, 'exists', async () => (trainerActive ? { _id: 'tu1' } : null));
  mock.method(Booking, 'exists', async () => (clash ? { _id: 'b0' } : null));
  const created = [];
  mock.method(Booking, 'create', async (data) => { created.push(data); return { _id: 'b1', ...data }; });
  return created;
}

const create = (body, res = fakeRes()) =>
  createBooking({ user: { _id: 'c1' }, body: { trainer: 't1', durationHours: 2, mode: 'online', notes: '', sessionDate: future(5), ...body } }, res).then(() => res);

afterEach(() => mock.restoreAll());

describe('createBooking', () => {
  it('books a free slot, copying the hourly rate and computing the cost and end time', async () => {
    const created = stubBookingWorld();
    const start = future(5);
    const res = await create({ sessionDate: start, durationHours: 3 });
    assert.equal(res.statusCode, 201);
    assert.equal(created[0].totalCost, 6000);
    assert.equal(created[0].sessionEnd.getTime(), start.getTime() + 3 * HOUR);
  });

  it('requires an active membership', async () => {
    stubBookingWorld({ member: false });
    await assert.rejects(create({}), (e) => e.statusCode === 403);
  });

  it('rejects a trainer that is not approved or whose account is inactive', async () => {
    stubBookingWorld({ trainerDoc: null });
    await assert.rejects(create({}), (e) => e.statusCode === 404);
    mock.restoreAll();
    stubBookingWorld({ trainerActive: false });
    await assert.rejects(create({}), (e) => e.statusCode === 404);
  });

  it('rejects a start time less than one hour away, but accepts one just beyond', async () => {
    stubBookingWorld();
    await assert.rejects(create({ sessionDate: new Date(Date.now() + HOUR - 60_000) }), /at least 1 hour/);
    await assert.doesNotReject(create({ sessionDate: new Date(Date.now() + HOUR + 60_000) }));
  });

  it('rejects a start time more than 90 days away, but accepts one just inside', async () => {
    stubBookingWorld();
    await assert.rejects(create({ sessionDate: future(91 * 24) }), /up to 90 days/);
    await assert.doesNotReject(create({ sessionDate: future(89 * 24) }));
  });

  it('rejects a session mode the trainer does not offer', async () => {
    stubBookingWorld({ trainerDoc: trainer({ availability: 'in-person' }) });
    await assert.rejects(create({ mode: 'online' }), /only offers in-person/);
  });

  it('accepts either mode from a trainer who offers both', async () => {
    stubBookingWorld();
    await assert.doesNotReject(create({ mode: 'in-person' }));
  });

  it('rejects an overlapping booking with 409', async () => {
    stubBookingWorld({ clash: true });
    await assert.rejects(create({}), (e) => e.statusCode === 409);
  });
});

describe('updateBookingStatus', () => {
  const booking = (extra = {}) => ({
    _id: 'b1', customer: { equals: (id) => id === 'c1' }, trainer: 't1',
    sessionDate: future(5), status: 'pending',
    save: async function save() { return this; }, populate: async function populate() { return this; },
    ...extra,
  });
  const update = (status, { user, doc }) => {
    mock.method(Booking, 'findById', async () => doc);
    mock.method(Trainer, 'exists', async (filter) => (filter.user === 'tu1' ? { _id: 't1' } : null));
    const res = fakeRes();
    return updateBookingStatus({ params: { id: 'b1' }, body: { status }, user }, res).then(() => res);
  };
  const customer = { _id: 'c1', role: 'customer' };
  const trainerUser = { _id: 'tu1', role: 'trainer' };

  it('lets the customer cancel a pending booking', async () => {
    const res = await update('cancelled', { user: customer, doc: booking() });
    assert.equal(res.body.booking.status, 'cancelled');
  });

  it('lets the trainer confirm, then complete once the session has started', async () => {
    const doc = booking();
    await update('confirmed', { user: trainerUser, doc });
    doc.sessionDate = new Date(Date.now() - HOUR);
    assert.equal((await update('completed', { user: trainerUser, doc })).body.booking.status, 'completed');
  });

  it('refuses to complete a session that has not started', async () => {
    await assert.rejects(update('completed', { user: trainerUser, doc: booking({ status: 'confirmed' }) }), /hasn't started/);
  });

  it('refuses transitions the actor is not allowed to make', async () => {
    await assert.rejects(update('confirmed', { user: customer, doc: booking() }), /can't be marked/);
    await assert.rejects(update('declined', { user: trainerUser, doc: booking({ status: 'confirmed' }) }), /can't be marked/);
  });

  it('refuses any change to a finished booking', async () => {
    await assert.rejects(update('cancelled', { user: customer, doc: booking({ status: 'completed' }) }), /can't be marked/);
  });

  it('stops a customer cancelling a session in the past', async () => {
    await assert.rejects(update('cancelled', { user: customer, doc: booking({ sessionDate: future(-2) }) }), /Past sessions/);
  });

  it('forbids people who are not part of the booking', async () => {
    await assert.rejects(update('cancelled', { user: { _id: 'other', role: 'customer' }, doc: booking() }), (e) => e.statusCode === 403);
  });

  it('returns 404 for an unknown booking', async () => {
    await assert.rejects(update('cancelled', { user: customer, doc: null }), (e) => e.statusCode === 404);
  });
});

describe('reviewBooking', () => {
  const run = (doc, body = { rating: 5, comment: 'Great' }) => {
    mock.method(Booking, 'findOne', async () => doc);
    const created = [];
    mock.method(Review, 'create', async (data) => { created.push(data); return data; });
    const res = fakeRes();
    return reviewBooking({ params: { id: 'b1' }, body, user: { _id: 'c1' } }, res).then(() => ({ res, created }));
  };
  const completed = (extra = {}) => ({ _id: 'b1', trainer: 't1', status: 'completed', isReviewed: false, save: async function s() { return this; }, ...extra });

  it('saves a review for a completed session and marks the booking as reviewed', async () => {
    const doc = completed();
    const { res, created } = await run(doc);
    assert.equal(res.statusCode, 201);
    assert.equal(created[0].rating, 5);
    assert.equal(doc.isReviewed, true);
  });

  it('refuses reviews before the session is completed', async () => {
    await assert.rejects(run(completed({ status: 'confirmed' })), /once it is completed/);
  });

  it('allows only one review per session', async () => {
    await assert.rejects(run(completed({ isReviewed: true })), (e) => e.statusCode === 409);
  });

  it('returns 404 when the booking is not the customer\'s', async () => {
    await assert.rejects(run(null), (e) => e.statusCode === 404);
  });
});
