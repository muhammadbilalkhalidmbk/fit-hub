import { DailyCheckin } from '../../models/DailyCheckin.js';
import { FitnessProfile } from '../../models/FitnessProfile.js';
import { FoodLog } from '../../models/FoodLog.js';
import { Subscription } from '../../models/Subscription.js';
import { User } from '../../models/User.js';
import { WorkoutPlan } from '../../models/WorkoutPlan.js';
import { addDays, todayKey } from '../../utils/dates.js';
import { getTargets, sumFood } from './context.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * Builds today's personalised check-in question from the member's own data
 * (yesterday's food and workout, today's planned session). No AI call needed.
 */
export async function buildFollowUpPrompt(userId) {
  const today = todayKey();
  const yesterday = addDays(today, -1);
  const [user, profile, yesterdayFood, yesterdayCheckin, plan] = await Promise.all([
    User.findById(userId).select('name').lean(),
    FitnessProfile.findOne({ user: userId }).lean(),
    FoodLog.find({ user: userId, date: yesterday }).lean(),
    DailyCheckin.findOne({ user: userId, date: yesterday, status: 'completed' }).lean(),
    WorkoutPlan.findOne({ user: userId, isActive: true }).select('schedule').lean(),
  ]);

  const parts = [`Hi ${user?.name?.split(' ')[0] ?? 'there'}!`];
  const todaysSession = plan?.schedule.find((d) => d.day === WEEKDAYS[new Date().getDay()]);
  if (todaysSession) parts.push(todaysSession.isRest ? 'Today is a rest day in your plan.' : `Today's session: ${todaysSession.focus}.`);

  if (yesterdayFood.length) {
    const targets = await getTargets(userId, profile);
    const eaten = Math.round(sumFood(yesterdayFood).calories);
    parts.push(targets ? `Yesterday you logged ${eaten} of ${targets.calories} kcal.` : `Yesterday you logged ${eaten} kcal.`);
  }
  if (yesterdayCheckin?.workoutDone) parts.push('You completed your workout yesterday — great consistency!');

  parts.push('How did today go? Tell me about your workout, diet, sleep, energy and water.');
  return parts.join(' ');
}

/**
 * Creates today's pending check-in for every active member (once a day).
 * The unique (user, date) index plus upsert makes this safe to run repeatedly
 * without creating duplicate follow-ups.
 */
export async function createDailyFollowUps() {
  const today = todayKey();
  const memberIds = await Subscription.distinct('user', { status: 'active', endDate: { $gt: new Date() } });
  const existing = new Set((await DailyCheckin.find({ date: today, user: { $in: memberIds } }).distinct('user')).map(String));

  let created = 0;
  for (const userId of memberIds) {
    if (existing.has(String(userId))) continue;
    const prompt = await buildFollowUpPrompt(userId);
    const result = await DailyCheckin.updateOne(
      { user: userId, date: today },
      { $setOnInsert: { user: userId, date: today, status: 'pending', prompt } },
      { upsert: true },
    );
    created += result.upsertedCount;
  }
  return created;
}
