import { isAdmin } from '../middleware/auth.js';
import { Plan } from '../models/Plan.js';
import { Subscription } from '../models/Subscription.js';
import { ApiError } from '../utils/ApiError.js';

/** GET /api/plans (?scope=all for admins to include inactive plans) */
export async function listPlans(req, res) {
  const filter = isAdmin(req) && req.query.scope === 'all' ? {} : { isActive: true };
  const plans = await Plan.find(filter).sort({ durationMonths: 1 });
  res.json({ plans });
}

export async function getPlan(req, res) {
  const plan = await Plan.findById(req.params.id);
  if (!plan || (!plan.isActive && !isAdmin(req))) throw ApiError.notFound('Plan not found');
  res.json({ plan });
}

export async function createPlan(req, res) {
  const plan = await Plan.create(req.body);
  res.status(201).json({ plan });
}

export async function updatePlan(req, res) {
  const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true });
  if (!plan) throw ApiError.notFound('Plan not found');
  res.json({ plan });
}

export async function deletePlan(req, res) {
  if (await Subscription.exists({ plan: req.params.id })) {
    throw ApiError.conflict('Customers have subscribed to this plan. Deactivate it instead of deleting.');
  }
  const plan = await Plan.findByIdAndDelete(req.params.id);
  if (!plan) throw ApiError.notFound('Plan not found');
  res.json({ message: 'Plan deleted' });
}
