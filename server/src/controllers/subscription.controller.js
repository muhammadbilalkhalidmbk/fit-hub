import fs from 'node:fs';
import { receiptPath } from '../middleware/upload.js';
import { Plan } from '../models/Plan.js';
import { Subscription } from '../models/Subscription.js';
import { ApiError } from '../utils/ApiError.js';
import { withLock } from '../utils/lock.js';

/** Adds calendar months without spilling over: 31 Jan + 1 month is the end of February. */
function addMonths(date, months) {
  const result = new Date(date);
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

/** POST /api/subscriptions (customer, multipart with a "receipt" image) */
export async function createSubscription(req, res) {
  if (!req.file) throw ApiError.badRequest('Please upload your payment receipt', { receipt: 'Receipt is required' });

  const plan = await Plan.findOne({ _id: req.body.plan, isActive: true });
  if (!plan) throw ApiError.notFound('This plan is no longer available');

  const subscription = await withLock(`subscription:${req.user._id}`, async () => {
    if (await Subscription.exists({ user: req.user._id, status: 'pending' })) {
      throw ApiError.conflict('You already have a membership request awaiting review');
    }
    return Subscription.create({
      user: req.user._id,
      plan: plan._id,
      planSnapshot: { name: plan.name, price: plan.price, durationMonths: plan.durationMonths },
      paymentMethod: req.body.paymentMethod,
      transactionId: req.body.transactionId,
      receipt: req.file.filename,
    });
  });
  res.status(201).json({ subscription });
}

/** GET /api/subscriptions/mine — history plus the membership currently in effect. */
export async function listMySubscriptions(req, res) {
  const [subscriptions, current] = await Promise.all([
    Subscription.find({ user: req.user._id }).sort({ createdAt: -1 }),
    Subscription.findCurrent(req.user._id),
  ]);
  res.json({ subscriptions, current });
}

/** GET /api/subscriptions?status= (admin) */
export async function listSubscriptions(req, res) {
  const filter = {};
  if (['pending', 'active', 'rejected'].includes(req.query.status)) filter.status = req.query.status;

  const subscriptions = await Subscription.find(filter)
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 });
  res.json({ subscriptions });
}

async function findPending(id) {
  const subscription = await Subscription.findById(id);
  if (!subscription) throw ApiError.notFound('Subscription not found');
  if (subscription.status !== 'pending') throw ApiError.badRequest('This request has already been reviewed');
  return subscription;
}

/**
 * PATCH /api/subscriptions/:id/approve (admin). If the customer still has
 * time left on a membership, the new one starts when the current one ends.
 */
export async function approveSubscription(req, res) {
  const subscription = await findPending(req.params.id);
  const current = await Subscription.findCurrent(subscription.user);
  const startDate = current ? current.endDate : new Date();

  subscription.status = 'active';
  subscription.startDate = startDate;
  subscription.endDate = addMonths(startDate, subscription.planSnapshot.durationMonths);
  subscription.reviewedAt = new Date();
  await subscription.save();
  await subscription.populate('user', 'name email phone');
  res.json({ subscription });
}

export async function rejectSubscription(req, res) {
  const subscription = await findPending(req.params.id);
  subscription.status = 'rejected';
  subscription.rejectionReason = req.body.reason;
  subscription.reviewedAt = new Date();
  await subscription.save();
  await subscription.populate('user', 'name email phone');
  res.json({ subscription });
}

/** GET /api/subscriptions/:id/receipt — only the owner or an admin may view it. */
export async function getReceipt(req, res) {
  const subscription = await Subscription.findById(req.params.id);
  if (!subscription) throw ApiError.notFound('Subscription not found');

  const isOwner = subscription.user.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') throw ApiError.forbidden();

  const filePath = receiptPath(subscription.receipt);
  if (!fs.existsSync(filePath)) throw ApiError.notFound('Receipt file is missing');
  res.sendFile(filePath);
}
