import { getQuota } from '../../middleware/aiAccess.js';
import { AIConversation, MAX_STORED_MESSAGES } from '../../models/AIConversation.js';
import { AIUsageLog } from '../../models/AIUsageLog.js';
import { DailyCheckin } from '../../models/DailyCheckin.js';
import { FitnessProfile } from '../../models/FitnessProfile.js';
import { generate, getProviderHealth, isAIConfigured } from '../../services/ai/aiClient.js';
import { fullAssessment } from '../../services/fitness/calculators.js';
import { buildMemberContext } from '../../services/fitness/context.js';
import {
  asUserMessage,
  BASIC_PERSONA,
  COACH_PERSONA,
  OFF_TOPIC_REPLY,
  OFF_TOPIC_SENTINEL,
  sanitize,
  screenMessage,
} from '../../services/fitness/guard.js';
import { ApiError } from '../../utils/ApiError.js';
import { todayKey } from '../../utils/dates.js';

/** GET /api/ai/status — access level, daily allowance and whether today's check-in is due. */
export async function getStatus(req, res) {
  const [quota, profile, checkin] = await Promise.all([
    getQuota(req),
    req.user ? FitnessProfile.exists({ user: req.user._id }) : null,
    req.aiTier === 'member' ? DailyCheckin.findOne({ user: req.user._id, date: todayKey() }).select('status').lean() : null,
  ]);
  res.json({
    tier: req.aiTier,
    aiAvailable: isAIConfigured(),
    quota,
    hasProfile: Boolean(profile),
    checkinDue: req.aiTier === 'member' && checkin?.status !== 'completed',
  });
}

/** POST /api/ai/calculate — BMI, BMR, TDEE and targets. Free for everyone, no AI used. */
export function calculate(req, res) {
  res.json({ result: fullAssessment(req.body) });
}

/* ---------------- Chat ---------------- */

const toModelMessage = (m) => ({ role: m.role, content: m.role === 'user' ? asUserMessage(m.content) : m.content });

/**
 * POST /api/ai/chat
 * Members get a personalised coach with saved conversations; everyone else
 * gets general fitness answers (nothing is stored for them).
 */
export async function chat(req, res) {
  const { message, conversationId } = req.body;

  const screen = screenMessage(message);
  if (!screen.allowed) {
    return res.json({ reply: OFF_TOPIC_REPLY, rejected: true, conversationId: conversationId ?? null });
  }

  const isMember = req.aiTier === 'member';
  let conversation = null;
  let system = BASIC_PERSONA;
  let history = [];

  if (isMember) {
    conversation = conversationId
      ? await AIConversation.findOne({ _id: conversationId, user: req.user._id })
      : new AIConversation({ user: req.user._id, title: sanitize(message, 60) });
    if (!conversation) throw ApiError.notFound('Conversation not found');

    const context = await buildMemberContext(req.user._id);
    system = `${COACH_PERSONA}

You are coaching this member. Use their data below to personalise advice (targets, allergies, limitations, recent progress). Never invent data that isn't there; if their profile is missing, suggest completing it in the AI Coach.
${context.text}`;
    history = conversation.messages.slice(-12);
  }

  const result = await generate({
    task: 'chat',
    userId: req.user._id,
    system,
    messages: [...history.map(toModelMessage), { role: 'user', content: asUserMessage(message) }],
    maxTokens: 1500,
    temperature: 0.7,
    timeoutMs: 20_000, // chat should feel snappy; a hung model is retried / skipped sooner
  });

  const rejected = result.text.includes(OFF_TOPIC_SENTINEL);
  const reply = rejected ? OFF_TOPIC_REPLY : result.text;

  if (conversation) {
    conversation.messages.push({ role: 'user', content: message }, { role: 'assistant', content: reply });
    if (conversation.messages.length > MAX_STORED_MESSAGES) {
      conversation.messages = conversation.messages.slice(-MAX_STORED_MESSAGES);
    }
    await conversation.save();
  }

  res.json({ reply, rejected, conversationId: conversation?._id ?? null, provider: result.provider });
}

export async function listConversations(req, res) {
  const conversations = await AIConversation.find({ user: req.user._id })
    .select('title updatedAt')
    .sort({ updatedAt: -1 })
    .limit(30)
    .lean();
  res.json({ conversations });
}

export async function getConversation(req, res) {
  const conversation = await AIConversation.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!conversation) throw ApiError.notFound('Conversation not found');
  res.json({ conversation });
}

export async function deleteConversation(req, res) {
  const result = await AIConversation.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!result.deletedCount) throw ApiError.notFound('Conversation not found');
  res.json({ message: 'Conversation deleted' });
}

/* ---------------- Fitness profile ---------------- */

export async function getProfile(req, res) {
  const profile = await FitnessProfile.findOne({ user: req.user._id });
  res.json({ profile, assessment: profile ? fullAssessment(profile) : null });
}

/** PUT /api/ai/profile — create or update; the member never re-enters stored data. */
export async function saveProfile(req, res) {
  const profile = await FitnessProfile.findOneAndUpdate(
    { user: req.user._id },
    { ...req.body, user: req.user._id },
    { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  res.json({ profile, assessment: fullAssessment(profile) });
}

/* ---------------- Admin monitoring ---------------- */

/** GET /api/ai/admin/health — provider status and last-24h usage (admin only). */
export async function getAIHealth(_req, res) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [byProvider, byTask] = await Promise.all([
    AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: '$provider',
          requests: { $sum: 1 },
          successes: { $sum: { $cond: ['$success', 1, 0] } },
          avgLatencyMs: { $avg: '$latencyMs' },
          inputTokens: { $sum: '$inputTokens' },
          outputTokens: { $sum: '$outputTokens' },
        },
      },
    ]),
    AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: since }, success: true } },
      { $group: { _id: '$task', requests: { $sum: 1 } } },
      { $sort: { requests: -1 } },
    ]),
  ]);
  res.json({ providers: getProviderHealth(), last24h: { byProvider, byTask } });
}
