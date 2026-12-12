import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { aiConfig } from '../config/ai.js';
import { AIUsageLog } from '../models/AIUsageLog.js';
import { Subscription } from '../models/Subscription.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Works out the AI access level on the server — the client is never trusted:
 *  - "guest":  not logged in (calculators only)
 *  - "basic":  logged in without an active membership (general AI)
 *  - "member": customer with an active FitHub membership (all AI features)
 */
export async function attachAITier(req, _res, next) {
  req.aiTier = 'guest';
  req.membership = null;
  if (req.user) {
    req.membership = req.user.role === 'customer' ? await Subscription.findCurrent(req.user._id) : null;
    req.aiTier = req.membership ? 'member' : 'basic';
  }
  next();
}

export function requireMember(req, _res, next) {
  if (!req.user) throw ApiError.unauthorized();
  if (req.aiTier !== 'member') {
    throw new ApiError(403, 'This AI feature is available to FitHub members. Get a membership to unlock it.', {
      code: 'MEMBERSHIP_REQUIRED',
    });
  }
  next();
}

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/** How many AI calls the user has made today and their daily allowance. */
export async function getQuota(req) {
  const limit = req.aiTier === 'member' ? aiConfig.dailyLimits.member : aiConfig.dailyLimits.basic;
  if (!req.user) return { used: 0, limit: 0 };
  const used = await AIUsageLog.countDocuments({ user: req.user._id, success: true, createdAt: { $gte: startOfToday() } });
  return { used, limit };
}

/** Blocks the request once the user's daily AI allowance is used up. */
export async function enforceDailyQuota(req, _res, next) {
  const { used, limit } = await getQuota(req);
  if (used >= limit) {
    throw new ApiError(429, `You've reached today's AI limit (${limit} requests). It resets at midnight.`);
  }
  next();
}

/** Burst protection for AI endpoints: per user (or IP for guests). */
export const aiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 12,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? `user:${req.user._id}` : `ip:${ipKeyGenerator(req.ip)}`),
  message: { message: 'Too many AI requests. Please wait a moment and try again.' },
});

/** Food database lookups don't use AI, but they do use our shared external API quota. */
export const lookupRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `user:${req.user._id}`,
  message: { message: 'Too many searches. Please wait a moment and try again.' },
});
